/**
 * Native reference catalogues, embedded into the server bundle so imports work
 * identically in every runtime: hosted preview, Windows package and local dev —
 * with no dependency on the current working directory or filesystem layout.
 */
import achats2026 from "../db/import/native-references/achats-2026.json";
import articlesReclasses from "../db/import/native-references/articles-reclasses.json";
import controleTechnique from "../db/import/native-references/controle-technique.json";
import epiDecharges2026 from "../db/import/native-references/epi-decharges-2026.json";
import inventoryAdministration2022 from "../db/import/native-references/inventory-administration-2022.json";
import inventoryMagasinTabainet2026 from "../db/import/native-references/inventory-magasin-tabainet-2026.json";
import personnelBetobag from "../db/import/native-references/personnel-betobag.json";
import personnelRouiba from "../db/import/native-references/personnel-rouiba.json";
import sorties2026 from "../db/import/native-references/sorties-2026.json";
import vehiclesAffectations2026 from "../db/import/native-references/vehicles-affectations-2026.json";

const REFERENCES: Record<string, unknown[]> = {
  "achats-2026.json": achats2026 as unknown[],
  "articles-reclasses.json": articlesReclasses as unknown[],
  "controle-technique.json": controleTechnique as unknown[],
  "epi-decharges-2026.json": epiDecharges2026 as unknown[],
  "inventory-administration-2022.json": inventoryAdministration2022 as unknown[],
  "inventory-magasin-tabainet-2026.json": inventoryMagasinTabainet2026 as unknown[],
  "personnel-betobag.json": personnelBetobag as unknown[],
  "personnel-rouiba.json": personnelRouiba as unknown[],
  "sorties-2026.json": sorties2026 as unknown[],
  "vehicles-affectations-2026.json": vehiclesAffectations2026 as unknown[],
};

export function getNativeReference(file: string): unknown[] {
  const rows = REFERENCES[file];
  if (!rows) throw new Error(`Référentiel natif introuvable : ${file}`);
  return rows;
}
