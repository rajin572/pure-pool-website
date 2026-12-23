"use client";

import SpinLoader from "@/components/ui/CustomUi/SpinLoader";
import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ChevronRight, FileText, ShieldCheck } from "lucide-react";
import Container from "@/components/ui/CustomUi/Container";
import { errorMessage } from "@/lib/apiRequest";
import { resolveImageUrl } from "@/helpers/config/envConfig";
import {
  getMyPools,
  getPoolEquipment,
  type IEquipmentItem,
  type IPoolSummary,
} from "@/service/MyPoolService/MyPoolServiceApi";
import { getDocuments, type DocumentRecord } from "@/service/DocumentsService/DocumentsServiceApi";
import {
  WARRANTY_STATUS_LABEL,
  WARRANTY_STATUS_STYLE,
  claimPoolName,
  getWarrantyClaims,
  warrantyCoverageStyle,
  warrantyCoverageText,
  type IWarrantyClaim,
} from "@/service/WarrantyService/WarrantyServiceApi";
import { WarrantyClaimModal } from "./WarrantyClaimModal";

interface PoolEquipment {
  pool: IPoolSummary;
  equipment: IEquipmentItem[];
  documents: DocumentRecord[];
}

type TTab = "machines" | "claims";

const WARRANTY_BADGE: Record<string, string> = {
  VALID: "text-emerald-700 bg-emerald-50 border border-emerald-300",
  EXPIRED: "text-red-700 bg-red-50 border border-red-200",
  UNKNOWN: "text-gray-700 bg-gray-100 border border-gray-300",
};

const WARRANTY_LABEL: Record<string, string> = {
  VALID: "Under warranty",
  EXPIRED: "Warranty expired",
  UNKNOWN: "Warranty not recorded",
};

const OPEN_STATUSES = ["OPEN", "IN_REVIEW", "APPROVED"];
const CLAIMS_PAGE = 100;

const formatDate = (iso?: string) => (iso ? new Date(iso).toLocaleDateString() : "—");

const docsFor = (item: IEquipmentItem, documents: DocumentRecord[]) =>
  documents.filter(
    (d) => (d.kind === "MANUAL" || d.kind === "WARRANTY") && (d.equipmentId === item._id || item.manualDocumentId === d._id),
  );

/** Every claim of the customer (the list is paged by the backend). */
const loadAllClaims = async () => {
  const all: IWarrantyClaim[] = [];
  for (let page = 1; page <= 20; page++) {
    const res = await getWarrantyClaims({ page, limit: CLAIMS_PAGE });
    if (!res.success) return res;
    all.push(...res.data);
    if (all.length >= (res.meta?.total ?? all.length) || res.data.length === 0) break;
  }
  return { success: true as const, data: all };
};

const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = "" }) => (
  <div className={`bg-white rounded-2xl border border-gray-200/80 shadow-xs ${className}`}>{children}</div>
);

export const EquipmentWarrantiesClient: React.FC<{ initialTab?: TTab }> = ({ initialTab = "machines" }) => {
  const [pools, setPools] = useState<PoolEquipment[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [claims, setClaims] = useState<IWarrantyClaim[] | null>(null);
  const [claimsError, setClaimsError] = useState<string | null>(null);
  const [tab, setTab] = useState<TTab>(initialTab);
  const [claimFilter, setClaimFilter] = useState<"open" | "closed">("open");
  const [modal, setModal] = useState<{ open: boolean; poolId?: string; equipmentId?: string }>({ open: false });

  /** bumped after a claim is sent, to read the list again */
  const [claimsReload, setClaimsReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await loadAllClaims();
      if (cancelled) return;
      if (res.success) {
        setClaims(res.data);
        setClaimsError(null);
      } else {
        setClaimsError(errorMessage(res, "We couldn't load your warranty claims."));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [claimsReload]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const poolsRes = await getMyPools();
      if (cancelled) return;
      if (!poolsRes.success) {
        setLoadError(errorMessage(poolsRes, "We couldn't load your pools."));
        return;
      }
      const results = await Promise.all(
        poolsRes.data.map(async (pool) => {
          const [eqRes, docRes] = await Promise.all([getPoolEquipment(pool._id), getDocuments({ poolId: pool._id, limit: 100 })]);
          return { pool, eqRes, docRes };
        }),
      );
      if (cancelled) return;
      const failed = results.find((r) => !r.eqRes.success || !r.docRes.success);
      if (failed) {
        const bad = !failed.eqRes.success ? failed.eqRes : failed.docRes;
        setLoadError(errorMessage(bad, "We couldn't load your equipment."));
        return;
      }
      setPools(
        results.map((r) => ({
          pool: r.pool,
          equipment: (r.eqRes.success ? r.eqRes.data : []).filter((e) => e.status === "ACTIVE" || e.status === "REPAIR_NEEDED"),
          documents: r.docRes.success ? r.docRes.data : [],
        })),
      );
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // machine id → its claim that is still open (a second one would be refused by the backend)
  const openClaimByMachine = useMemo(() => {
    const map = new Map<string, IWarrantyClaim>();
    for (const c of claims ?? []) if (c.equipmentId && OPEN_STATUSES.includes(c.status)) map.set(c.equipmentId, c);
    return map;
  }, [claims]);

  const openCount = claims?.filter((c) => OPEN_STATUSES.includes(c.status)).length ?? 0;
  const shownClaims = (claims ?? []).filter((c) => OPEN_STATUSES.includes(c.status) === (claimFilter === "open"));
  const hasEquipment = pools?.some((p) => p.equipment.length > 0);
  const equipmentByPool = useMemo(
    () => Object.fromEntries((pools ?? []).map((p) => [p.pool._id, p.equipment])),
    [pools],
  );

  const openModal = (poolId?: string, equipmentId?: string) => setModal({ open: true, poolId, equipmentId });

  const renderMachines = () => {
    if (loadError) return <Card className="py-16 text-center text-sm text-red-600">{loadError}</Card>;
    if (!pools) return <Card className="py-16 flex justify-center"><SpinLoader /></Card>;
    if (!hasEquipment)
      return (
        <Card className="py-16 px-4 text-center text-sm text-gray-500">
          No machines are listed for your pool yet. Machines sold with your plan appear here after your first payment.
        </Card>
      );
    return (
      <>
        {pools
          .filter((p) => p.equipment.length > 0)
          .map(({ pool, equipment, documents }) => (
            <section key={pool._id} className="flex flex-col gap-3">
              <h2 className="text-zinc-900 text-lg font-bold">{pool.name}</h2>
              {equipment.map((item) => {
                const itemDocs = docsFor(item, documents);
                const warranty = item.warrantyStatus || "UNKNOWN";
                const openClaim = openClaimByMachine.get(item._id);
                return (
                  <div key={item._id} className="w-full p-5 bg-white rounded-2xl border border-gray-200/90 flex flex-col gap-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-zinc-900 font-semibold text-base">{item.type}</div>
                        <div className="text-zinc-500 text-sm mt-0.5">
                          {[item.brand, item.model].filter(Boolean).join(" ") || "Model to be added at installation"}
                          {item.serialNumber ? ` · S/N ${item.serialNumber}` : ""}
                        </div>
                      </div>
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold shrink-0 ${WARRANTY_BADGE[warranty]}`}>
                        <ShieldCheck className="size-3.5" />
                        {warranty === "UNKNOWN" && !item.installedAt ? "Warranty starts at installation" : WARRANTY_LABEL[warranty]}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
                      <div>
                        <div className="text-zinc-500">Installed</div>
                        <div className="text-zinc-900 font-semibold mt-0.5">{item.installedAt ? formatDate(item.installedAt) : "Not installed yet"}</div>
                      </div>
                      <div>
                        <div className="text-zinc-500">Warranty ends</div>
                        <div className="text-zinc-900 font-semibold mt-0.5">{formatDate(item.warrantyEndsAt)}</div>
                      </div>
                      {item.condition && (
                        <div>
                          <div className="text-zinc-500">Condition</div>
                          <div className="text-zinc-900 font-semibold mt-0.5 capitalize">{item.condition.toLowerCase()}</div>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
                      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                        {itemDocs.length === 0 ? (
                          <span className="text-sm text-zinc-400">No manual or warranty document on file.</span>
                        ) : (
                          itemDocs.map((d) => (
                            <a
                              key={d._id}
                              href={resolveImageUrl(d.url)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 text-sm font-semibold"
                            >
                              <FileText className="size-4" />
                              {d.title}
                            </a>
                          ))
                        )}
                      </div>
                      {openClaim ? (
                        <Link
                          href={`/equipment-manuals-warranties/claims/${openClaim._id}`}
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700 hover:text-amber-800"
                        >
                          Claim {openClaim.number} · {WARRANTY_STATUS_LABEL[openClaim.status]}
                          <ChevronRight className="size-4" />
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openModal(pool._id, item._id)}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-red-200 bg-white hover:bg-red-50 text-red-600 text-sm font-bold cursor-pointer transition-colors"
                        >
                          <AlertTriangle className="size-4" />
                          Report a fault
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </section>
          ))}
      </>
    );
  };

  const renderClaims = () => {
    if (claimsError) return <Card className="py-16 text-center text-sm text-red-600">{claimsError}</Card>;
    if (!claims) return <Card className="py-16 flex justify-center"><SpinLoader /></Card>;
    return (
      <>
        <div className="flex items-center gap-2">
          {(["open", "closed"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setClaimFilter(f)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all cursor-pointer ${
                claimFilter === f ? "bg-sky-600 text-white shadow-xs" : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
              }`}
            >
              {f === "open" ? `Open (${openCount})` : `Closed (${claims.length - openCount})`}
            </button>
          ))}
        </div>
        {shownClaims.length === 0 ? (
          <Card className="py-16 px-4 text-center text-sm text-gray-500">
            {claims.length === 0
              ? "You haven't reported any fault yet. If a machine stops working, use “Report a fault”."
              : claimFilter === "open"
                ? "You have no open claims."
                : "You have no closed claims."}
          </Card>
        ) : (
          shownClaims.map((c) => (
            <Link
              key={c._id}
              href={`/equipment-manuals-warranties/claims/${c._id}`}
              className="w-full p-5 bg-white rounded-2xl border border-gray-200/90 flex items-center justify-between gap-4 hover:border-blue-200 hover:shadow-xs transition-all"
            >
              <div className="min-w-0 flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="text-zinc-900 font-semibold text-base">{c.number}</span>
                  <span className="text-zinc-500 text-sm">{formatDate(c.createdAt)}</span>
                </div>
                <div className="text-zinc-700 text-sm font-medium">
                  {[c.machine, c.model].filter(Boolean).join(" · ") || "Machine"} · {claimPoolName(c)}
                </div>
                <div className="text-zinc-500 text-sm line-clamp-1">{c.description}</div>
                <span className={`self-start inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-semibold ${warrantyCoverageStyle(c.withinWarranty)}`}>
                  {warrantyCoverageText(c.withinWarranty, c.warrantyEndsAt)}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={`inline-flex items-center px-3 py-1 rounded-lg text-xs font-semibold ${WARRANTY_STATUS_STYLE[c.status]}`}>
                  {WARRANTY_STATUS_LABEL[c.status]}
                </span>
                <ChevronRight className="size-4 text-zinc-400" />
              </div>
            </Link>
          ))
        )}
      </>
    );
  };

  return (
    <main className="w-full min-h-screen bg-[#F9FAFB] flex flex-col">
      <div className="w-full bg-[#041D37] h-20 sm:h-24 shadow-xs" />

      <div className="w-full py-10 md:py-14">
        <Container>
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="text-zinc-900 text-2xl sm:text-3xl font-bold tracking-tight">Warranty</h1>
                <p className="text-zinc-600 text-sm sm:text-base font-medium mt-1">
                  Your machines, their manuals and warranty, and any fault you have reported.
                </p>
              </div>
              <div className="flex items-center gap-4">
                <Link href="/documents" className="text-sm font-semibold text-sky-600 hover:text-sky-700">
                  All documents
                </Link>
                <button
                  type="button"
                  onClick={() => openModal()}
                  disabled={!pools}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white text-sm font-bold shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <AlertTriangle className="size-4" />
                  Report a fault
                </button>
              </div>
            </div>

            <div role="tablist" className="flex items-center gap-2 border-b border-gray-200">
              {([
                ["machines", "My machines"],
                ["claims", `My warranty claims${openCount > 0 ? ` (${openCount} open)` : ""}`],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  role="tab"
                  type="button"
                  aria-selected={tab === id}
                  onClick={() => setTab(id)}
                  className={`px-4 py-3 text-sm font-semibold -mb-px border-b-2 transition-colors cursor-pointer ${
                    tab === id ? "border-sky-600 text-sky-700" : "border-transparent text-zinc-500 hover:text-zinc-800"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {tab === "machines" ? renderMachines() : renderClaims()}
          </div>
        </Container>
      </div>

      <WarrantyClaimModal
        open={modal.open}
        onOpenChange={(open) => setModal((m) => ({ ...m, open }))}
        pools={(pools ?? []).map((p) => p.pool)}
        equipmentByPool={equipmentByPool}
        defaultPoolId={modal.poolId}
        defaultEquipmentId={modal.equipmentId}
        onCreated={() => {
          setClaimsReload((n) => n + 1);
          setTab("claims");
          setClaimFilter("open");
        }}
      />
    </main>
  );
};

export default EquipmentWarrantiesClient;
