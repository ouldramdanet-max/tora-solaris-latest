import { eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { organizations, stockItems } from "../db/schema";
import { getDb } from "./queries/connection";
import { recordEvent } from "./audit";
import {
  CANONICAL_CATALOG,
  CANONICAL_CATALOG_SOURCE,
  isBetobagOrganization,
} from "./canonical-catalog-source";

export { isBetobagOrganization } from "./canonical-catalog-source";

/**
 * Restore only the audited BETOBAG catalogue. Native items and confirmed stock
 * quantities are never replaced. The org-scoped barcode is the idempotency key,
 * so running the restoration again cannot duplicate the 952 source records.
 */
export async function restoreBetobagCatalog(orgId: number, userId: number) {
  const db = getDb();
  const organizationRows = await db
    .select({ id: organizations.id, name: organizations.name })
    .from(organizations)
    .where(eq(organizations.id, orgId))
    .limit(1);
  const organization = organizationRows[0];
  if (!organization || !isBetobagOrganization(organization.name)) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "La restauration du catalogue canonique est réservée à l’organisation BETOBAG.",
    });
  }

  const existingItems = await db
    .select({ barcode: stockItems.barcode })
    .from(stockItems)
    .where(eq(stockItems.orgId, orgId));
  const existingBarcodes = new Set(existingItems.map(row => row.barcode).filter(Boolean));
  const missing = CANONICAL_CATALOG.filter(row => !existingBarcodes.has(row.barcode));
  const values = missing.map(row => ({
    orgId,
    reference: row.reference || "À confirmer",
    designation: row.designation,
    category: row.category,
    subcategory: row.subcategory,
    barcode: row.barcode,
    unit: row.unit,
    quantity: 0,
    minStock: 0,
    stockTracked: false,
    catalogStatus: row.catalogStatus,
    sourceData: row.sourceData,
    site: "Catalogue V366 · inventaire à confirmer",
  }));

  await db.transaction(async tx => {
    for (let offset = 0; offset < values.length; offset += 100) {
      await tx.insert(stockItems).values(values.slice(offset, offset + 100));
    }
  });

  if (values.length) {
    await recordEvent({
      orgId,
      userId,
      category: "stock",
      action: "BETOBAG_CANONICAL_CATALOG_RESTORED",
      entity: "organization",
      entityId: orgId,
      message: `${values.length} références BETOBAG restaurées avec leurs codes-barres d’origine.`,
      metadata: {
        imported: values.length,
        skipped: CANONICAL_CATALOG.length - values.length,
        source: CANONICAL_CATALOG_SOURCE,
      },
    });
  }

  const finalItems = await db
    .select({ barcode: stockItems.barcode, catalogStatus: stockItems.catalogStatus })
    .from(stockItems)
    .where(eq(stockItems.orgId, orgId));
  return {
    imported: values.length,
    skipped: CANONICAL_CATALOG.length - values.length,
    total: finalItems.length,
    historical: finalItems.filter(row => row.catalogStatus === "historical").length,
    needsReview: finalItems.filter(row => row.catalogStatus === "needs_review").length,
    uniqueBarcodes: new Set(finalItems.map(row => row.barcode).filter(Boolean)).size,
  };
}
