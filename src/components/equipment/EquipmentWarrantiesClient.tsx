"use client";

import SpinLoader from "@/components/ui/CustomUi/SpinLoader";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { FileText, ShieldCheck } from "lucide-react";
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

interface PoolEquipment {
  pool: IPoolSummary;
  equipment: IEquipmentItem[];
  documents: DocumentRecord[];
}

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

const formatDate = (iso?: string) => (iso ? new Date(iso).toLocaleDateString() : "—");

const docsFor = (item: IEquipmentItem, documents: DocumentRecord[]) =>
  documents.filter(
    (d) => (d.kind === "MANUAL" || d.kind === "WARRANTY") && (d.equipmentId === item._id || item.manualDocumentId === d._id),
  );

export const EquipmentWarrantiesClient: React.FC = () => {
  const [pools, setPools] = useState<PoolEquipment[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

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

  const hasEquipment = pools?.some((p) => p.equipment.length > 0);

  return (
    <main className="w-full min-h-screen bg-[#F9FAFB] flex flex-col">
      <div className="w-full bg-[#041D37] h-20 sm:h-24 shadow-xs" />

      <div className="w-full py-10 md:py-14">
        <Container>
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="text-zinc-900 text-2xl sm:text-3xl font-bold tracking-tight">Equipment, Manuals &amp; Warranties</h1>
                <p className="text-zinc-600 text-sm sm:text-base font-medium mt-1">Everything installed at your pool, with its manual and warranty.</p>
              </div>
              <Link href="/documents" className="text-sm font-semibold text-sky-600 hover:text-sky-700">
                All documents
              </Link>
            </div>

            {loadError ? (
              <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs py-16 text-center text-sm text-red-600">{loadError}</div>
            ) : !pools ? (
              <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs py-16 flex justify-center"><SpinLoader /></div>
            ) : !hasEquipment ? (
              <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs py-16 text-center text-sm text-gray-500">
                No equipment has been recorded for your pool yet.
              </div>
            ) : (
              pools
                .filter((p) => p.equipment.length > 0)
                .map(({ pool, equipment, documents }) => (
                  <section key={pool._id} className="flex flex-col gap-3">
                    <h2 className="text-zinc-900 text-lg font-bold">{pool.name}</h2>
                    {equipment.map((item) => {
                      const itemDocs = docsFor(item, documents);
                      const warranty = item.warrantyStatus || "UNKNOWN";
                      return (
                        <div key={item._id} className="w-full p-5 bg-white rounded-2xl border border-gray-200/90 flex flex-col gap-4">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="text-zinc-900 font-semibold text-base">{item.type}</div>
                              <div className="text-zinc-500 text-sm mt-0.5">
                                {[item.brand, item.model].filter(Boolean).join(" ") || "—"}
                                {item.serialNumber ? ` · S/N ${item.serialNumber}` : ""}
                              </div>
                            </div>
                            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold shrink-0 ${WARRANTY_BADGE[warranty]}`}>
                              <ShieldCheck className="size-3.5" />
                              {WARRANTY_LABEL[warranty]}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
                            <div>
                              <div className="text-zinc-500">Installed</div>
                              <div className="text-zinc-900 font-semibold mt-0.5">{formatDate(item.installedAt)}</div>
                            </div>
                            <div>
                              <div className="text-zinc-500">Warranty ends</div>
                              <div className="text-zinc-900 font-semibold mt-0.5">{formatDate(item.warrantyEndsAt)}</div>
                            </div>
                            <div>
                              <div className="text-zinc-500">Condition</div>
                              <div className="text-zinc-900 font-semibold mt-0.5 capitalize">{item.condition.toLowerCase()}</div>
                            </div>
                          </div>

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
                        </div>
                      );
                    })}
                  </section>
                ))
            )}
          </div>
        </Container>
      </div>
    </main>
  );
};

export default EquipmentWarrantiesClient;
