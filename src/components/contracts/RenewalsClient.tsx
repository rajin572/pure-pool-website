"use client";

import SpinLoader from "@/components/ui/CustomUi/SpinLoader";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import Container from "@/components/ui/CustomUi/Container";
import { errorMessage } from "@/lib/apiRequest";
import { getContracts, type ContractRecord } from "@/service/ContractsService/ContractsServiceApi";

const formatDate = (iso?: string) => (iso ? new Date(iso).toLocaleDateString() : "—");

const planName = (c: ContractRecord) => (typeof c.planId === "object" && c.planId ? c.planId.name : "—");

const Section: React.FC<{ title: string; hint?: string; children: React.ReactNode }> = ({ title, hint, children }) => (
  <section className="flex flex-col gap-3">
    <div>
      <h2 className="text-zinc-900 text-lg font-bold">{title}</h2>
      {hint && <p className="text-zinc-500 text-sm mt-0.5">{hint}</p>}
    </div>
    {children}
  </section>
);

const Row: React.FC<{ contract: ContractRecord; right: React.ReactNode }> = ({ contract, right }) => (
  <Link
    href={`/contracts/${contract._id}`}
    className="w-full p-5 bg-white rounded-2xl border border-gray-200/90 flex items-center justify-between gap-4 hover:border-blue-200 hover:shadow-xs transition-all"
  >
    <div className="min-w-0">
      <div className="text-zinc-900 font-semibold text-base truncate">{contract.number || contract._id}</div>
      <div className="text-zinc-500 text-sm mt-0.5">
        {planName(contract)} · €{contract.lockedPrice.toLocaleString()}/year{contract.paymentPlan === "INSTALMENTS" && contract.instalments?.length ? ` (${contract.instalments.length} payments)` : ""} · {formatDate(contract.startsAt)} – {formatDate(contract.endsAt)}
      </div>
    </div>
    <div className="shrink-0 text-right">{right}</div>
  </Link>
);

const Empty: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs py-8 text-center text-sm text-gray-500">{children}</div>
);

export const RenewalsClient: React.FC = () => {
  const [contracts, setContracts] = useState<ContractRecord[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await getContracts();
      if (cancelled) return;
      if (res.success) setContracts(res.data);
      else setLoadError(errorMessage(res, "We couldn't load your contracts."));
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const awaiting = contracts?.filter((c) => c.kind === "RENEWAL" && c.status === "AWAITING_SIGNATURE") ?? [];
  const endingSoon = contracts?.filter((c) => c.displayStatus === "ENDING_SOON") ?? [];
  const past = contracts?.filter((c) => c.kind === "RENEWAL" && c.status !== "AWAITING_SIGNATURE") ?? [];

  return (
    <main className="w-full min-h-screen bg-[#F9FAFB] flex flex-col">
      <div className="w-full bg-[#041D37] h-20 sm:h-24 shadow-xs" />

      <div className="w-full py-10 md:py-14">
        <Container>
          <div className="flex flex-col gap-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="text-zinc-900 text-2xl sm:text-3xl font-bold tracking-tight">Contracts &amp; Renewals</h1>
                <p className="text-zinc-600 text-sm sm:text-base font-medium mt-1">
                  Contracts coming to an end and renewals waiting for your signature.
                </p>
              </div>
              <Link href="/contracts" className="text-sm font-semibold text-sky-600 hover:text-sky-700">
                All my contracts
              </Link>
            </div>

            {loadError ? (
              <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs py-16 text-center text-sm text-red-600">{loadError}</div>
            ) : !contracts ? (
              <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs py-16 flex justify-center"><SpinLoader /></div>
            ) : (
              <>
                <Section title="Awaiting your signature" hint="Open a renewal to review it and sign.">
                  {awaiting.length === 0 ? (
                    <Empty>No renewals are waiting for your signature.</Empty>
                  ) : (
                    awaiting.map((c) => (
                      <Row
                        key={c._id}
                        contract={c}
                        right={<span className="inline-flex px-3 py-1 rounded-lg text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-300">Sign now</span>}
                      />
                    ))
                  )}
                </Section>

                <Section
                  title="Ending soon"
                  hint="Our office prepares your renewal ahead of the end date. If you have not heard from us, get in touch."
                >
                  {endingSoon.length === 0 ? (
                    <Empty>None of your contracts are ending soon.</Empty>
                  ) : (
                    endingSoon.map((c) => (
                      <Row
                        key={c._id}
                        contract={c}
                        right={
                          <span className="inline-flex px-3 py-1 rounded-lg text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-300">
                            {c.daysLeft !== null ? `${c.daysLeft} day${c.daysLeft === 1 ? "" : "s"} left` : "Ending soon"}
                          </span>
                        }
                      />
                    ))
                  )}
                  {endingSoon.length > 0 && (
                    <Link href="/contact" className="w-fit text-sm font-semibold text-sky-600 hover:text-sky-700">
                      Ask about renewing
                    </Link>
                  )}
                </Section>

                {past.length > 0 && (
                  <Section title="Previous renewals">
                    {past.map((c) => (
                      <Row
                        key={c._id}
                        contract={c}
                        right={<span className="text-xs font-semibold text-zinc-500">{c.displayStatus === "ENDING_SOON" ? "Ending soon" : c.displayStatus.replace("_", " ")}</span>}
                      />
                    ))}
                  </Section>
                )}
              </>
            )}
          </div>
        </Container>
      </div>
    </main>
  );
};

export default RenewalsClient;
