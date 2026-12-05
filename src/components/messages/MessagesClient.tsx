"use client";

import SpinLoader from "@/components/ui/CustomUi/SpinLoader";
import React, { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, MessageCircle } from "lucide-react";
import Container from "@/components/ui/CustomUi/Container";
import { errorMessage } from "@/lib/apiRequest";
import { timeAgo } from "@/components/shared/NotificationBell";
import {
  createConversation,
  listConversations,
  type IConversation,
} from "@/service/ChatService/ChatServiceApi";
import MessageThread from "./MessageThread";

export const MessagesClient: React.FC = () => {
  const [conversations, setConversations] = useState<IConversation[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);

  // Customer chats only: the AI assistant lives in the chat bubble.
  const refresh = useCallback(async () => {
    const res = await listConversations({ kind: "DIRECT,CUSTOMER_SUPPORT" });
    if (!res.success) {
      setLoadError(errorMessage(res, "We couldn't load your messages."));
      return;
    }
    setLoadError(null);
    setConversations(res.data);
  }, []);

  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const onVisible = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(first);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  const handleMessageOffice = async () => {
    setOpening(true);
    const res = await createConversation({ kind: "CUSTOMER_SUPPORT" });
    setOpening(false);
    if (!res.success) {
      toast.error(errorMessage(res, "We couldn't open a conversation with the office."));
      return;
    }
    await refresh();
    setActiveId(res.data._id);
  };

  const active = conversations?.find((c) => c._id === activeId) ?? null;

  return (
    <main className="w-full min-h-screen bg-[#F9FAFB] flex flex-col">
      <div className="w-full bg-[#041D37] h-20 sm:h-24 shadow-xs" />

      <div className="w-full py-10 md:py-14">
        <Container>
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="text-zinc-900 text-2xl sm:text-3xl font-bold tracking-tight">Messages</h1>
                <p className="text-zinc-600 text-sm sm:text-base font-medium mt-1">Chat with the Pure Pool office and with your pool technician.</p>
              </div>
              <button
                type="button"
                onClick={handleMessageOffice}
                disabled={opening}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-br from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white text-sm font-bold rounded-xl shadow-sm transition-all cursor-pointer disabled:opacity-60"
              >
                <MessageCircle className="size-4" />
                {opening ? "Opening..." : "Message the office"}
              </button>
            </div>

            {loadError ? (
              <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs py-16 text-center text-sm text-red-600">{loadError}</div>
            ) : !conversations ? (
              <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs py-16 flex justify-center"><SpinLoader /></div>
            ) : conversations.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs py-16 text-center text-sm text-gray-500">
                No conversations yet. Use &quot;Message the office&quot; to start one, or message your technician from a service visit.
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-gray-200/90 shadow-xs overflow-hidden grid md:grid-cols-[320px_1fr] h-[70vh] min-h-[420px]">
                <ul className={`${active ? "hidden md:block" : "block"} overflow-y-auto border-r border-gray-100`}>
                  {conversations.map((c) => (
                    <li key={c._id} className="border-b border-gray-50 last:border-0">
                      <button
                        type="button"
                        onClick={() => setActiveId(c._id)}
                        className={`w-full text-left px-4 py-3.5 flex flex-col gap-0.5 hover:bg-gray-50 transition-colors cursor-pointer ${c._id === activeId ? "bg-sky-50/60" : ""}`}
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-zinc-900 truncate">{c.title || c.name || "Conversation"}</span>
                          {!!c.unreadCount && (
                            <span className="min-w-5 h-5 px-1.5 rounded-full bg-sky-500 text-white text-[11px] font-bold leading-5 text-center shrink-0">{c.unreadCount}</span>
                          )}
                        </span>
                        <span className="text-xs text-zinc-500 truncate">{c.lastMessage?.text || "No messages yet"}</span>
                        {c.lastMessage?.at && <span className="text-[11px] text-zinc-400">{timeAgo(c.lastMessage.at)}</span>}
                      </button>
                    </li>
                  ))}
                </ul>

                <div className={`${active ? "flex" : "hidden md:flex"} flex-col min-h-0 min-w-0`}>
                  {active ? (
                    <>
                      <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100">
                        <button
                          type="button"
                          onClick={() => setActiveId(null)}
                          aria-label="Back to conversations"
                          className="md:hidden text-zinc-600 cursor-pointer"
                        >
                          <ArrowLeft className="size-5" />
                        </button>
                        <span className="text-sm font-bold text-zinc-900 truncate">{active.title || active.name || "Conversation"}</span>
                      </div>
                      <div className="flex-1 min-h-0">
                        <MessageThread key={active._id} conversationId={active._id} onActivity={refresh} />
                      </div>
                    </>
                  ) : (
                    <div className="flex-1 flex items-center justify-center text-sm text-gray-400">Select a conversation to read it.</div>
                  )}
                </div>
              </div>
            )}
          </div>
        </Container>
      </div>
    </main>
  );
};

export default MessagesClient;
