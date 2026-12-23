"use client";

import SpinLoader from "@/components/ui/CustomUi/SpinLoader";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCheck, Loader2 } from "lucide-react";
import Container from "@/components/ui/CustomUi/Container";
import { errorMessage } from "@/lib/apiRequest";
import { timeAgo } from "@/components/shared/NotificationBell";
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  notificationHref,
  type INotification,
} from "@/service/NotificationService/NotificationServiceApi";

const PAGE_SIZE = 20;

export const NotificationsClient: React.FC = () => {
  const router = useRouter();
  const [items, setItems] = useState<INotification[] | null>(null);
  const [total, setTotal] = useState(0);
  const [unread, setUnread] = useState(0);
  const [page, setPage] = useState(1);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await listNotifications(PAGE_SIZE, 1);
      if (cancelled) return;
      if (!res.success) {
        setLoadError(errorMessage(res, "We couldn't load your notifications."));
        return;
      }
      setItems(res.data.items);
      setTotal(res.data.total);
      setUnread(res.data.unread);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleLoadMore = async () => {
    setLoadingMore(true);
    const res = await listNotifications(PAGE_SIZE, page + 1);
    setLoadingMore(false);
    if (!res.success) {
      toast.error(errorMessage(res, "We couldn't load more notifications."));
      return;
    }
    setItems((cur) => [...(cur ?? []), ...res.data.items]);
    setTotal(res.data.total);
    setUnread(res.data.unread);
    setPage(page + 1);
  };

  const handleRead = async (n: INotification) => {
    if (n.readAt) return;
    const readAt = new Date().toISOString();
    setItems((cur) => cur?.map((x) => (x._id === n._id ? { ...x, readAt } : x)) ?? cur);
    setUnread((c) => Math.max(0, c - 1));
    const res = await markNotificationRead(n._id);
    if (!res.success) {
      setItems((cur) => cur?.map((x) => (x._id === n._id ? { ...x, readAt: undefined } : x)) ?? cur);
      setUnread((c) => c + 1);
      toast.error(errorMessage(res, "We couldn't mark it as read."));
    }
  };

  const handleOpen = (n: INotification) => {
    handleRead(n);
    const href = notificationHref(n);
    if (href) router.push(href);
  };

  const handleReadAll = async () => {
    setMarkingAll(true);
    const res = await markAllNotificationsRead();
    setMarkingAll(false);
    if (!res.success) {
      toast.error(errorMessage(res, "We couldn't mark them as read."));
      return;
    }
    const readAt = new Date().toISOString();
    setItems((cur) => cur?.map((x) => (x.readAt ? x : { ...x, readAt })) ?? cur);
    setUnread(0);
  };

  return (
    <main className="w-full min-h-screen bg-[#F9FAFB] flex flex-col">
      <div className="w-full bg-[#041D37] h-20 sm:h-24 shadow-xs" />

      <div className="w-full py-10 md:py-14">
        <Container>
          <div className="max-w-3xl mx-auto flex flex-col gap-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="text-zinc-900 text-2xl sm:text-3xl font-bold tracking-tight">Notifications</h1>
                <p className="text-zinc-600 text-sm sm:text-base font-medium mt-1">
                  {items
                    ? unread > 0
                      ? `${unread} unread`
                      : "You’re all caught up."
                    : "Updates about your pool, quotes, contracts and invoices."}
                </p>
              </div>
              <button
                type="button"
                onClick={handleReadAll}
                disabled={unread === 0 || markingAll}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-600 hover:text-sky-700 disabled:text-zinc-300 disabled:cursor-not-allowed cursor-pointer"
              >
                <CheckCheck className="size-4" />
                Mark all as read
              </button>
            </div>

            {loadError ? (
              <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs py-16 text-center text-sm text-red-600">{loadError}</div>
            ) : !items ? (
              <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs py-16 flex justify-center"><SpinLoader /></div>
            ) : items.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs py-16 text-center text-sm text-gray-500">No notifications yet.</div>
            ) : (
              <>
                <ul className="bg-white rounded-2xl border border-gray-200/90 shadow-xs overflow-hidden">
                  {items.map((n) => (
                    <li key={n._id} className="border-b border-gray-100 last:border-0">
                      <button
                        type="button"
                        onClick={() => handleOpen(n)}
                        className={`w-full text-left px-5 py-4 flex gap-3 hover:bg-gray-50 transition-colors cursor-pointer ${n.readAt ? "" : "bg-sky-50/50"}`}
                      >
                        <span aria-hidden className={`mt-2 size-2 rounded-full shrink-0 ${n.readAt ? "bg-transparent" : "bg-sky-500"}`} />
                        <span className="min-w-0 flex-1">
                          <span className={`block text-sm sm:text-base leading-snug ${n.readAt ? "font-medium text-zinc-700" : "font-semibold text-zinc-900"}`}>{n.title}</span>
                          {n.body && <span className="block text-sm text-zinc-500 mt-0.5 leading-snug">{n.body}</span>}
                          <span className="block text-xs text-zinc-400 mt-1.5">{timeAgo(n.createdAt)}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>

                {items.length < total && (
                  <button
                    type="button"
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                    className="self-center inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-gray-200 hover:bg-gray-50 text-zinc-900 text-sm font-semibold rounded-xl transition-all cursor-pointer disabled:opacity-60"
                  >
                    {loadingMore && <Loader2 className="size-4 animate-spin" />}
                    Load more
                  </button>
                )}
              </>
            )}
          </div>
        </Container>
      </div>
    </main>
  );
};

export default NotificationsClient;
