import { describe, expect, it } from "vitest";
import { CANONICAL_CATALOG_AUDIT, isBetobagOrganization } from "./canonical-catalog-source";

describe("BETOBAG canonical catalog", () => {
  it("keeps every audited source record and barcode", () => {
    expect(CANONICAL_CATALOG_AUDIT).toEqual({
      total: 952,
      historical: 801,
      needsReview: 151,
      uniqueBarcodes: 952,
    });
  });

  it("limits automatic restoration to the explicit BETOBAG organization", () => {
    expect(isBetobagOrganization("BETOBAG")).toBe(true);
    expect(isBetobagOrganization(" betobag ")).toBe(true);
    expect(isBetobagOrganization("Entreprise Test Universal")).toBe(false);
    expect(isBetobagOrganization("Espace personnel · BETOBAG")).toBe(false);
  });
});
