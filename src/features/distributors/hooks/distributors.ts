import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import type { FetchDistributorsParams } from "../types/distributors";

type UseDistributorsQueryProps = FetchDistributorsParams;

function formatSafeEntryDate(entryDate?: number): string {
  if (typeof entryDate !== "number" || !Number.isFinite(entryDate)) {
    return new Date().toISOString().split("T")[0];
  }
  const date = new Date(entryDate);
  if (Number.isNaN(date.getTime())) {
    return new Date().toISOString().split("T")[0];
  }
  return date.toISOString().split("T")[0];
}

export const useDistributorsQuery = ({
  coverageAreaId,
  status,
  fullName,
  search,
  paymentStatus,
  documentNumber,
  transportationTypeId,
  documentType,
  page = 1,
  limit = 20,
}: UseDistributorsQueryProps) => {
  const args = {
    coverageAreaId:
      coverageAreaId && coverageAreaId !== "all"
        ? (coverageAreaId as Id<"coverageAreas">)
        : undefined,
    status: status !== undefined ? status : undefined,
    transportationTypeId:
      transportationTypeId && transportationTypeId !== "all"
        ? (transportationTypeId as Id<"transportationTypes">)
        : undefined,
  };

  const results = useQuery(api.distributors.listAll, args);

  // Client-side filtering, newest-first sorting, and pagination
  let filteredResults = (results || [])
    .slice()
    .sort((a, b) => (b._creationTime ?? 0) - (a._creationTime ?? 0));

  if (fullName) {
    const term = fullName.toLowerCase();
    filteredResults = filteredResults.filter((d) =>
      d.title.toLowerCase().includes(term)
    );
  }

  if (documentNumber) {
    const doc = documentNumber.toLowerCase();
    filteredResults = filteredResults.filter((d) =>
      d.documentNumber.toLowerCase().includes(doc)
    );
  }

  if (documentType && documentType !== "all") {
    filteredResults = filteredResults.filter((d) => d.documentType === documentType);
  }

  if (search) {
    const term = search.toLowerCase();
    filteredResults = filteredResults.filter(
      (d) =>
        d.title.toLowerCase().includes(term) ||
        d.documentNumber.toLowerCase().includes(term) ||
        (d.email?.toLowerCase().includes(term) ?? false)
    );
  }

  if (paymentStatus && paymentStatus !== "all") {
    const target = paymentStatus.toLowerCase();
    filteredResults = filteredResults.filter(
      (d) => d.paymentStatus?.toLowerCase() === target
    );
  }

  const totalCount = filteredResults.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const paginatedData = filteredResults.slice(
    (safePage - 1) * limit,
    safePage * limit
  );

  // Map to Distributor interface
  const distributors = paginatedData.map((d) => ({
    id: d._id,
    status: d.status,
    title: d.title,
    currentAvailability: d.currentAvailability,
    documentNumber: d.documentNumber,
    entryDate: formatSafeEntryDate(d.entryDate),
    vehicleId: d.vehicleId || null,
    email: d.email || null,
    observations: d.observations || null,
    phoneNumber: d.phoneNumber,
    documentType: { id: d.documentType, name: d.documentType },
    coverageArea: d.coverageArea
      ? { id: d.coverageArea._id, name: d.coverageArea.name }
      : { id: "", name: "" },
    transportationType: d.transportationType
      ? { id: d.transportationType._id, name: d.transportationType.name }
      : { id: "", name: "" },
    paymentStatus: d.paymentStatus,
  }));

  return {
    data: {
      distributors,
      totalPages,
      totalCount,
    },
    isLoading: results === undefined,
  };
};
