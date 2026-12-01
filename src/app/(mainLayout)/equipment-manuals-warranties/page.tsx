import React from "react";
import { Metadata } from "next";
import { EquipmentWarrantiesClient } from "@/components/equipment/EquipmentWarrantiesClient";

export const metadata: Metadata = {
  title: "Equipment, Manuals & Warranties | Pure Pool",
  description: "Everything installed at your pool, with its manual and warranty.",
};

export default function EquipmentManualsWarrantiesPage() {
  return <EquipmentWarrantiesClient />;
}
