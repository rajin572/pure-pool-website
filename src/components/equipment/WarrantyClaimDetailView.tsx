"use client";

import SpinLoader from "@/components/ui/CustomUi/SpinLoader";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarDays } from "lucide-react";
import Container from "@/components/ui/CustomUi/Container";
import { resolveImageUrl } from "@/helpers/config/envConfig";
import { siteConfig } from "@/lib/site-config";
import {
  WARRANTY_STATUS_LABEL,
  WARRANTY_STATUS_STYLE,
  getWarrantyClaim,
  warrantyCoverageStyle,
  warrantyCoverageText,
  type IWarrantyClaimDetail,
  type IWarrantyClaimEvent,
} from "@/service/WarrantyService/WarrantyServiceApi";

const formatDate = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString() : "—");
const formatDateTime = (iso: string) => new Date(iso).toLocaleString();

const eventTitle = (e: IWarrantyClaimEvent) =>
  e.type === "OPENED"
    ? "Claim received"
    : e.type === "NOTE"
      ? "Note from our team"
      : e.status
        ? WARRANTY_STATUS_LABEL[e.status]
        : "Update";

const eventAuthor = (e: IWarrantyClaimEvent) => {
  if (!e.by || typeof e.by !== "object") return null;
  return e.by.role === "CUSTOMER" ? "You" : e.by.name;
};

const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div>
    <div className="text-zinc-500">{label}</div>
    <div className="text-zinc-900 font-semibold mt-0.5">{children}</div>
  </div>
);

export const WarrantyClaimDetailView: React.FC<{ claimId: string }> = ({ claimId }) => {
  const [claim, setClaim] = useState<IWarrantyClaimDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await getWarrantyClaim(claimId);
      if (cancelled) return;
      if (res.success) setClaim(res.data);
      else setLoadError(res.error.message);
    })();
    return () => {
      cancelled = true;
    };
  }, [claimId]);

  const back = (
    <Link href="/equipment-manuals-warranties?tab=claims" className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-600 hover:text-sky-700">
      <ArrowLeft className="size-4" />
      My warranty claims
    </Link>
  );

  let body: React.ReactNode;
  if (loadError) {
    body = (
      <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs py-16 text-center text-sm text-red-600">{loadError}</div>
    );
  } else if (!claim) {
    body = (
      <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs py-16 flex justify-center"><SpinLoader /></div>
    );
  } else {
    const pool = typeof claim.poolId === "object" ? claim.poolId : null;
    const property = pool && typeof pool.propertyId === "object" && pool.propertyId ? pool.propertyId : null;
    const address = property ? [property.address, property.city].filter(Boolean).join(", ") : "";
    const events = [...(claim.events ?? [])].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
    body = (
      <>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-zinc-900 text-2xl sm:text-3xl font-bold tracking-tight">Claim {claim.number}</h1>
            <p className="text-zinc-600 text-sm sm:text-base font-medium mt-1">
              {[claim.machine, claim.model].filter(Boolean).join(" · ") || "Machine"}
              {pool ? ` · ${pool.name}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center px-3 py-1 rounded-lg text-xs font-semibold ${WARRANTY_STATUS_STYLE[claim.status]}`}>
              {WARRANTY_STATUS_LABEL[claim.status]}
            </span>
            <span className={`inline-flex items-center px-3 py-1 rounded-lg text-xs font-semibold ${warrantyCoverageStyle(claim.withinWarranty)}`}>
              {warrantyCoverageText(claim.withinWarranty, claim.warrantyEndsAt)}
            </span>
          </div>
        </div>

        {claim.status === "REJECTED" && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800 leading-relaxed">
            This claim is not covered by the warranty.
            {claim.resolution ? ` ${claim.resolution}` : ""} If you have questions, call us on{" "}
            <a href={siteConfig.contact.phoneHref} className="font-semibold underline">{siteConfig.contact.phone}</a> or write to{" "}
            <a href={`mailto:${siteConfig.contact.email}`} className="font-semibold underline">{siteConfig.contact.email}</a>.
          </div>
        )}
        {claim.status === "RESOLVED" && claim.resolution && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900 leading-relaxed">
            <div className="font-bold mb-1">Resolution</div>
            <p className="whitespace-pre-wrap">{claim.resolution}</p>
          </div>
        )}
        {claim.status === "APPROVED" && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900 leading-relaxed">
            Your claim is approved: it is covered by the warranty. We will get in touch to arrange the repair.
          </div>
        )}

        <div className="bg-white rounded-2xl border border-gray-200 p-6 flex flex-col gap-5 shadow-2xs">
          <h2 className="text-zinc-900 text-lg font-bold">Machine</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
            <Field label="Machine">{claim.machine || "—"}</Field>
            <Field label="Model">{claim.model || "—"}</Field>
            <Field label="Serial number">{claim.serialNumber || "—"}</Field>
            <Field label="Installed">{formatDate(claim.installedAt)}</Field>
            <Field label="Warranty ends">{formatDate(claim.warrantyEndsAt)}</Field>
            {address && <Field label="Address">{address}</Field>}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 flex flex-col gap-4 shadow-2xs">
          <h2 className="text-zinc-900 text-lg font-bold">What you reported</h2>
          <p className="text-sm text-zinc-700 leading-relaxed whitespace-pre-wrap">{claim.description}</p>
          {claim.photos.length > 0 && (
            <div className="flex gap-2 flex-wrap">
              {claim.photos.map((url, i) => (
                <a key={url} href={resolveImageUrl(url)} target="_blank" rel="noopener noreferrer" className="w-24 h-20 rounded-lg overflow-hidden border border-gray-200 bg-gray-50">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={resolveImageUrl(url)} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
                </a>
              ))}
            </div>
          )}
          <p className="text-xs text-zinc-400">Reported on {formatDateTime(claim.createdAt)}</p>
        </div>

        {claim.visitId && (
          <div className="bg-white rounded-2xl border border-gray-200 p-6 flex items-center gap-3 shadow-2xs">
            <CalendarDays className="size-5 text-sky-600 shrink-0" />
            <div className="text-sm">
              <div className="text-zinc-500">Technician visit</div>
              <div className="text-zinc-900 font-semibold">{formatDateTime(claim.visitId.scheduledAt)}</div>
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-gray-200 p-6 flex flex-col gap-4 shadow-2xs">
          <h2 className="text-zinc-900 text-lg font-bold">History</h2>
          {events.length === 0 ? (
            <p className="text-sm text-zinc-500">No updates yet.</p>
          ) : (
            <ol className="flex flex-col">
              {events.map((e, i) => (
                <li key={`${e.at}-${i}`} className="flex gap-3 pb-4 last:pb-0">
                  <span className="flex flex-col items-center">
                    <span className="mt-1.5 size-2.5 rounded-full bg-sky-500 shrink-0" />
                    {i < events.length - 1 && <span className="w-px flex-1 bg-gray-200 mt-1" />}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-zinc-900">{eventTitle(e)}</div>
                    <div className="text-xs text-zinc-400">
                      {formatDateTime(e.at)}
                      {eventAuthor(e) ? ` · ${eventAuthor(e)}` : ""}
                    </div>
                    {e.note && <p className="text-sm text-zinc-600 mt-1 whitespace-pre-wrap">{e.note}</p>}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </>
    );
  }

  return (
    <main className="w-full min-h-screen bg-[#F9FAFB] flex flex-col">
      <div className="w-full bg-[#041D37] h-20 sm:h-24 shadow-xs" />
      <div className="w-full py-10 md:py-14">
        <Container>
          <div className="max-w-3xl mx-auto flex flex-col gap-6">
            {back}
            {body}
          </div>
        </Container>
      </div>
    </main>
  );
};

export default WarrantyClaimDetailView;
