import { z } from "zod";
import catalogPackage from "../db/import/v366/catalog.json";

const catalogRecordSchema = z.object({
  designation: z.string().min(1),
  reference: z.string(),
  category: z.string().min(1),
  subcategory: z.string().nullable(),
  unit: z.string().min(1),
  barcode: z.string().min(1),
  catalogStatus: z.enum(["historical", "needs_review"]),
  sourceData: z.unknown(),
});

export const CANONICAL_CATALOG = z.object({ records: z.array(catalogRecordSchema) }).parse(catalogPackage).records;
export const CANONICAL_CATALOG_SOURCE = catalogPackage.source;
const uniqueBarcodes = new Set(CANONICAL_CATALOG.map(row => row.barcode));
const historical = CANONICAL_CATALOG.filter(row => row.catalogStatus === "historical").length;
const needsReview = CANONICAL_CATALOG.filter(row => row.catalogStatus === "needs_review").length;

if (
  CANONICAL_CATALOG.length !== 952 ||
  historical !== 801 ||
  needsReview !== 151 ||
  uniqueBarcodes.size !== 952
) {
  throw new Error("Le catalogue canonique BETOBAG est incomplet ou contient des codes-barres dupliqués.");
}

export const CANONICAL_CATALOG_AUDIT = Object.freeze({
  total: CANONICAL_CATALOG.length,
  historical,
  needsReview,
  uniqueBarcodes: uniqueBarcodes.size,
});

export function isBetobagOrganization(name: string) {
  return name.trim().toLocaleLowerCase("fr-FR") === "betobag";
}
