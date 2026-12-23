"use client";

import React, { useState } from "react";
import { CalendarClock } from "lucide-react";
import { toast } from "sonner";
import { setVisitSlot } from "@/service/PoolSettingsService/PoolSettingsServiceApi";
import { errorMessage } from "@/lib/apiRequest";

const DAYS = [
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
];
// 08:00 to 17:30, every half hour (the same range the API accepts).
const TIMES = Array.from({ length: 20 }, (_, i) => `${String(8 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);

const select =
  "w-full h-11 rounded-xl border border-gray-200 bg-white px-3 text-sm sm:text-base text-zinc-900 font-['Onest'] outline-none focus:border-blue-500";

interface Props {
  poolId: string;
  weekDay?: number;
  startTime?: string;
}

/**
 * Client document, 22 December 2026: the customer picks the weekly visit day and time; every week's
 * visit is booked on it. Saved on its own (not with the form's Save bar) because it moves visits.
 */
export const VisitDayCard: React.FC<Props> = ({ poolId, weekDay, startTime }) => {
  const [day, setDay] = useState(weekDay && weekDay >= 1 && weekDay <= 5 ? weekDay : 0);
  const [time, setTime] = useState(startTime && TIMES.includes(startTime) ? startTime : "");
  const [saved, setSaved] = useState({ day: weekDay, time: startTime });
  const [busy, setBusy] = useState(false);
  const changed = !!day && !!time && (day !== saved.day || time !== saved.time);

  const save = async () => {
    setBusy(true);
    const res = await setVisitSlot(poolId, { weekDay: day, startTime: time });
    setBusy(false);
    if (!res.success) {
      toast.error(errorMessage(res, "Could not save the visit day."));
      return;
    }
    setSaved({ day, time });
    const label = DAYS.find((d) => d.value === day)?.label;
    toast.success(
      res.data.moved
        ? `Saved. From tomorrow your visits are on ${label} at ${time}.`
        : `Saved. Your weekly visits will be on ${label} at ${time}.`,
    );
  };

  return (
    <div className="bg-white rounded-2xl p-5 sm:p-6 border border-gray-200/90 shadow-xs space-y-4">
      <div className="flex items-center gap-2">
        <CalendarClock className="size-5 text-blue-600" />
        <h3 className="text-lg font-bold text-zinc-900 font-['Onest'] leading-6">Weekly visit day</h3>
      </div>
      <p className="text-zinc-600 text-sm font-medium font-['Onest'] leading-relaxed">
        Choose the day and time that suit you. Your technician comes on that day every week.
      </p>
      <div className="grid grid-cols-2 gap-3">
        <select value={day} onChange={(e) => setDay(Number(e.target.value))} className={select} aria-label="Day">
          <option value={0} disabled>
            Day
          </option>
          {DAYS.map((d) => (
            <option key={d.value} value={d.value}>
              {d.label}
            </option>
          ))}
        </select>
        <select value={time} onChange={(e) => setTime(e.target.value)} className={select} aria-label="Time">
          <option value="" disabled>
            Time
          </option>
          {TIMES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>
      <button
        type="button"
        onClick={save}
        disabled={!changed || busy}
        className="w-full h-11 rounded-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold text-sm sm:text-base cursor-pointer disabled:cursor-not-allowed transition-colors"
      >
        {busy ? "Saving…" : "Save visit day"}
      </button>
    </div>
  );
};

export default VisitDayCard;
