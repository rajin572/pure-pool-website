"use client";

import React, { useEffect, useState } from "react";
import { CalendarDays } from "lucide-react";
import SpinLoader from "@/components/ui/CustomUi/SpinLoader";
import { errorMessage } from "@/lib/apiRequest";
import { getUpcomingVisits, type IUpcomingVisit } from "@/service/MyPoolService/MyPoolServiceApi";

const COLLAPSED = 12;

const TYPE_LABEL: Record<string, string> = {
  MAINTENANCE: "Maintenance visit",
  INSTALLATION: "Installation",
  REPAIR: "Repair",
  EXTRA: "Extra visit",
  EMERGENCY: "Emergency visit",
  INSPECTION: "Inspection",
};

const STATUS_LABEL: Record<IUpcomingVisit["status"], string> = {
  SCHEDULED: "Scheduled",
  ASSIGNED: "Scheduled",
  EN_ROUTE: "Technician on the way",
  IN_PROGRESS: "In progress",
};

const dateText = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
const timeText = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });

/** All the visit dates still to come on one pool. */
export const UpcomingVisits: React.FC<{ poolId: string }> = ({ poolId }) => {
  const [visits, setVisits] = useState<IUpcomingVisit[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setVisits(null);
      setError(null);
      const res = await getUpcomingVisits(poolId);
      if (cancelled) return;
      if (res.success) setVisits(res.data);
      else setError(errorMessage(res, "We couldn't load your upcoming visits."));
    })();
    return () => {
      cancelled = true;
    };
  }, [poolId]);

  const shown = visits && !showAll ? visits.slice(0, COLLAPSED) : visits;

  return (
    <section className="w-full bg-white rounded-2xl border border-gray-100 shadow-xs p-5 sm:p-6 flex flex-col gap-4">
      <div className="flex items-center gap-2.5">
        <CalendarDays className="size-5 text-sky-600" />
        <h2 className="text-gray-900 text-lg font-bold">Upcoming visits</h2>
        {visits && visits.length > 0 && <span className="text-sm text-gray-500 font-medium">({visits.length})</span>}
      </div>

      {error ? (
        <p className="text-sm text-red-600">{error}</p>
      ) : !shown ? (
        <div className="py-8 flex justify-center"><SpinLoader /></div>
      ) : shown.length === 0 ? (
        <p className="text-sm text-gray-500">No visits are scheduled yet. Your visit dates appear here once your plan is active.</p>
      ) : (
        <>
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {shown.map((v) => (
              <li key={v._id} className="p-3.5 rounded-xl border border-gray-200 bg-white flex flex-col gap-0.5">
                <span className="text-sm font-bold text-gray-900">{dateText(v.scheduledAt)}</span>
                <span className="text-sm text-gray-600">
                  {timeText(v.scheduledAt)} · {TYPE_LABEL[v.type ?? "MAINTENANCE"] ?? "Visit"}
                </span>
                <span className="text-xs text-gray-500">
                  {v.technicianId?.name ?? "Technician to be assigned"} · {STATUS_LABEL[v.status]}
                </span>
              </li>
            ))}
          </ul>
          {visits && visits.length > COLLAPSED && (
            <button
              type="button"
              onClick={() => setShowAll((s) => !s)}
              className="self-start text-sm font-semibold text-sky-600 hover:text-sky-700 cursor-pointer"
            >
              {showAll ? "Show fewer" : `Show all ${visits.length} visits`}
            </button>
          )}
        </>
      )}
    </section>
  );
};

export default UpcomingVisits;
