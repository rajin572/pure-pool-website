import React from "react";
import { Metadata } from "next";
import { MessagesClient } from "@/components/messages/MessagesClient";

export const metadata: Metadata = {
  title: "Messages | Pure Pool",
  description: "Chat with the Pure Pool office and with your pool technician.",
};

export default function MessagesPage() {
  return <MessagesClient />;
}
