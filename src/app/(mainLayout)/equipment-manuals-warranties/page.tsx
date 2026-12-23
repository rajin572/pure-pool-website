import React from "react";
import { Metadata } from "next";
import { EquipmentWarrantiesClient } from "@/components/equipment/EquipmentWarrantiesClient";

export const metadata: Metadata = {
  title: "Warranty | Pure Pool",
  description: "Your machines, their manuals and warranty, and any fault you have reported.",
};

interface WarrantyPageProps {
  searchParams: Promise<{ tab?: string }>;
}

export default async function EquipmentManualsWarrantiesPage({ searchParams }: WarrantyPageProps) {
  const { tab } = await searchParams;
  return <EquipmentWarrantiesClient initialTab={tab === "claims" ? "claims" : "machines"} />;
}
