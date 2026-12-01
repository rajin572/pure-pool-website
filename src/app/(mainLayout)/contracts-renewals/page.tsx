import React from "react";
import { Metadata } from "next";
import { RenewalsClient } from "@/components/contracts/RenewalsClient";

export const metadata: Metadata = {
  title: "Contracts & Renewals | Pure Pool",
  description: "Contracts coming to an end and renewals waiting for your signature.",
};

export default function ContractsRenewalsPage() {
  return <RenewalsClient />;
}
