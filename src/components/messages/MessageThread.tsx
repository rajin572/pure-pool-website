"use client";

import React, { useEffect, useRef, useState } from "react";
import { Loader2, Send } from "lucide-react";
import {
  getMessages,
  markConversationRead,
  sendMessage,
  type IMessage,
} from "@/service/ChatService/ChatServiceApi";
import { errorMessage } from "@/lib/apiRequest";
import { useSessionUser } from "@/lib/useSessionUser";
import { useSocket } from "@/context/socket-context";
import MessageAttachments, { messageText } from "@/components/messages/MessageAttachments";

interface Props {
  conversationId: string;
  /** Called after a message is sent so the list can refresh its preview. */
  onActivity?: () => void;
}

const senderIdOf = (senderId: IMessage["senderId"]) => (senderId && typeof senderId === "object" ? senderId._id : senderId);

export const MessageThread: React.FC<Props> = ({ conversationId, onActivity }) => {
  const me = useSessionUser();
  const socket = useSocket()?.socket;

  const [messages, setMessages] = useState<IMessage[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [inputText, setInputText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Load the conversation, and again whenever the tab regains focus (covers a missing socket).
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const res = await getMessages(conversationId, { limit: 50 });
      if (cancelled) return;
      if (!res.success) {
        setLoadError(errorMessage(res, "We couldn't load this conversation."));
        return;
      }
      setLoadError(null);
      setMessages([...res.data].reverse());
      markConversationRead(conversationId);
    };
    load();
    const onVisible = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [conversationId]);

  useEffect(() => {
    if (!socket) return;
    socket.emit("conversation:join", conversationId);
    const onNew = (payload: { conversationId: string; message: IMessage }) => {
      if (payload.conversationId !== conversationId) return;
      setMessages((prev) => (prev && !prev.some((m) => m._id === payload.message._id) ? [...prev, payload.message] : prev));
      markConversationRead(conversationId);
      onActivity?.();
    };
    socket.on("message:new", onNew);
    return () => {
      socket.emit("conversation:leave", conversationId);
      socket.off("message:new", onNew);
    };
  }, [socket, conversationId, onActivity]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    const text = inputText.trim();
    if (!text || isSending) return;
    setIsSending(true);
    setSendError(null);
    const res = await sendMessage(conversationId, text);
    setIsSending(false);
    if (!res.success) {
      setSendError(errorMessage(res, "We couldn't send your message."));
      return;
    }
    setInputText("");
    setMessages((prev) => (prev && !prev.some((m) => m._id === res.data._id) ? [...prev, res.data] : prev));
    onActivity?.();
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex-1 overflow-y-auto flex flex-col gap-3 p-4">
        {loadError ? (
          <div className="flex-1 flex items-center justify-center text-sm text-red-600 text-center px-6">{loadError}</div>
        ) : !messages ? (
          <div className="flex-1 flex items-center justify-center text-sm text-gray-500 gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading messages...
          </div>
        ) : messages.length === 0 ? (
          <div className="flex-1 flex items-center justify-center text-sm text-gray-400">No messages yet. Say hello to get started.</div>
        ) : (
          messages.map((msg) => {
            if (msg.source === "SYSTEM") {
              return (
                <div key={msg._id} className="flex justify-center">
                  <span className="text-xs text-gray-400 bg-gray-100 rounded-full px-3 py-1 text-center max-w-[90%]">{msg.text}</span>
                </div>
              );
            }
            const isOutgoing = senderIdOf(msg.senderId) === me?.id;
            return (
              <div key={msg._id} className={`flex ${isOutgoing ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap break-words ${isOutgoing ? "bg-sky-600 text-white" : "bg-gray-100 text-gray-900"}`}>
                  <MessageAttachments attachments={msg.attachments} />
                  {messageText(msg.text, msg.attachments)}
                  <div className={`text-[10px] mt-1 ${isOutgoing ? "text-sky-100" : "text-gray-400"}`}>
                    {new Date(msg.createdAt).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <div className="p-3 border-t border-gray-100">
        {sendError && <p className="text-xs text-red-600 pb-2">{sendError}</p>}
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            disabled={!messages}
            placeholder="Type a message..."
            className="flex-1 h-11 px-4 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-sky-500 disabled:opacity-60"
          />
          <button
            type="button"
            onClick={handleSend}
            disabled={!messages || !inputText.trim() || isSending}
            aria-label="Send message"
            className="w-11 h-11 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-40 text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default MessageThread;
