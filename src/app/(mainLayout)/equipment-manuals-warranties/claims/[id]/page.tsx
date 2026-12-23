import React from "react";
import { Metadata } from "next";
import { WarrantyClaimDetailView } from "@/components/equipment/WarrantyClaimDetailView";

interface ClaimPageProps {
  params: Promise<{
    id: string;
  }>;
}

export const metadata: Metadata = {
  title: "Warranty claim | Pure Pool",
};

export default async function WarrantyClaimPage({ params }: ClaimPageProps) {
  const { id } = await params;
  return <WarrantyClaimDetailView claimId={id} />;
}
