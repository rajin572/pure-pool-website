/**
 * Warranty claims (Postman folder "Warranty"): the customer reports a faulty machine, follows
 * the office's decision and reads the history. Client Components only.
 */
import { get, post } from "@/lib/apiRequest";

export type TWarrantyStatus = "OPEN" | "IN_REVIEW" | "APPROVED" | "REJECTED" | "RESOLVED";
export type TWarrantyTab = "open" | "closed";

/** What the customer reads for each status. */
export const WARRANTY_STATUS_LABEL: Record<TWarrantyStatus, string> = {
  OPEN: "Received",
  IN_REVIEW: "Under review",
  APPROVED: "Approved",
  REJECTED: "Not covered",
  RESOLVED: "Resolved",
};

export const WARRANTY_STATUS_STYLE: Record<TWarrantyStatus, string> = {
  OPEN: "text-sky-700 bg-sky-50 border border-sky-300",
  IN_REVIEW: "text-amber-700 bg-amber-50 border border-amber-300",
  APPROVED: "text-emerald-700 bg-emerald-50 border border-emerald-300",
  REJECTED: "text-red-700 bg-red-50 border border-red-200",
  RESOLVED: "text-gray-700 bg-gray-100 border border-gray-300",
};

const formatDay = (iso: string) => new Date(iso).toLocaleDateString();

/** "In warranty until …", "Warranty expired" or "Warranty to be checked". */
export const warrantyCoverageText = (withinWarranty: boolean | null | undefined, warrantyEndsAt?: string | null) => {
  if (withinWarranty === true) return warrantyEndsAt ? `In warranty until ${formatDay(warrantyEndsAt)}` : "In warranty";
  if (withinWarranty === false) return "Warranty expired";
  return "Warranty to be checked";
};

export const warrantyCoverageStyle = (withinWarranty: boolean | null | undefined) =>
  withinWarranty === true
    ? "text-emerald-700 bg-emerald-50 border border-emerald-300"
    : withinWarranty === false
      ? "text-red-700 bg-red-50 border border-red-200"
      : "text-gray-700 bg-gray-100 border border-gray-300";

interface IClaimPerson {
  name: string;
  role?: string;
}

/** `WarrantyClaim` as listed by `GET /warranty-claims` (the customer's own claims). */
export interface IWarrantyClaim {
  _id: string;
  number: string;
  poolId: { _id: string; name: string } | string;
  equipmentId?: string | null;
  machine?: string;
  model?: string;
  serialNumber?: string;
  installedAt?: string;
  warrantyEndsAt?: string;
  withinWarranty: boolean | null;
  description: string;
  photos: string[];
  status: TWarrantyStatus;
  openedBy?: IClaimPerson | string;
  resolution?: string;
  createdAt: string;
}

export interface IWarrantyClaimEvent {
  type: string;
  status?: TWarrantyStatus;
  at: string;
  by?: IClaimPerson | string | null;
  note?: string;
}

/** `GET /warranty-claims/:id`. */
export interface IWarrantyClaimDetail extends Omit<IWarrantyClaim, "poolId" | "equipmentId"> {
  poolId: { _id: string; name: string; propertyId?: { address?: string; city?: string } | string | null } | string;
  equipmentId: { _id: string; type: string; brand?: string; model?: string; serialNumber?: string } | null;
  visitId: { _id: string; scheduledAt: string; status: string } | null;
  events: IWarrantyClaimEvent[];
}

export interface IWarrantyClaimPayload {
  poolId: string;
  equipmentId?: string;
  machine?: string;
  model?: string;
  serialNumber?: string;
  description: string;
  photos?: string[];
}

export const WARRANTY_MAX_PHOTOS = 8;
export const WARRANTY_DESCRIPTION_MAX = 4000;

export const getWarrantyClaims = (params?: { tab?: TWarrantyTab; poolId?: string; page?: number; limit?: number }) =>
  get<IWarrantyClaim[]>("/warranty-claims", params);
export const getWarrantyClaim = (claimId: string) => get<IWarrantyClaimDetail>(`/warranty-claims/${claimId}`);
export const createWarrantyClaim = (payload: IWarrantyClaimPayload) => post<IWarrantyClaim>("/warranty-claims", payload);

/** The pool name of a claim, whether or not the pool came populated. */
export const claimPoolName = (c: { poolId: { name: string } | string }) => (typeof c.poolId === "object" ? c.poolId.name : "—");
