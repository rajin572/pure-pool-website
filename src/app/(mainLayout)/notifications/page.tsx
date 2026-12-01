import React from "react";
import { Metadata } from "next";
import { NotificationsClient } from "@/components/notifications/NotificationsClient";

export const metadata: Metadata = {
  title: "Notifications | Pure Pool",
  description: "Updates about your pool, quotes, contracts and invoices.",
};

export default function NotificationsPage() {
  return <NotificationsClient />;
}
