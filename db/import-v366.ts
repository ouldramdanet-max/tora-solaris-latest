import { readFileSync } from "node:fs";
import { and, eq } from "drizzle-orm";
import { getDb } from "../api/queries/connection";
import {
  employees,
  organizations,
  ownerReferences,
  productionPlants,
  stockItems,
} from "./schema";
import { recordEvent } from "../api/audit";

type CatalogRecord = {
  designation: string;
  reference: string;
  category: string;
  subcategory: string | null;
  unit: string;
  barcode: string;
  catalogStatus: "historical" | "needs_review";
  sourceData: unknown;
};
type PersonRecord = {
  id: string;
  name: string;
  job: string;
  company: string;
  site: string;
  status: string;
  source: string;
};

const orgArgument = process.argv.find(argument => /^\d+$/.test(argument));
const orgId = Number(orgArgument || process.env.TORA_IMPORT_ORG_ID);
if (!Number.isSafeInteger(orgId) || orgId <= 0)
  throw new Error("Usage: npx tsx -r dotenv/config db/import-v366.ts <BETOBAG_ORG_ID>");

const readJson = <T,>(name: string): T =>
  JSON.parse(readFileSync(new URL(`./import/v366/${name}.json`, import.meta.url), "utf8")) as T;
const catalog = readJson<{ records: CatalogRecord[] }>("catalog").records;
const people = readJson<{ records: PersonRecord[] }>("people").records;
const owners = readJson<{
  records: Array<{
    id: string;
    company: string;
    display_name: string;
    relation: string;
    verification: string;
    source: string;
    share_percent: number | null;
  }>;
}>("owners").records;
const plants = readJson<{
  records: Array<{
    plantKey: string;
    label: string;
    site: string;
    brand: string;
    active: boolean;
    source: string;
  }>;
}>("plants").records;

if (catalog.length !== 952 || people.length !== 121 || owners.length !== 1 || plants.length !== 3)
  throw new Error("Canonical V366 source counts do not match the audited data.");

const db = getDb();
const orgRows = await db.select().from(organizations).where(eq(organizations.id, orgId)).limit(1);
const organization = orgRows[0];
if (!organization || organization.name.trim().toLowerCase() !== "betobag")
  throw new Error("Refusing import: target is not the explicit BETOBAG organization.");

const [existingPeople, existingItems, existingOwners, existingPlants] = await Promise.all([
  db.select().from(employees).where(eq(employees.orgId, orgId)),
  db.select().from(stockItems).where(eq(stockItems.orgId, orgId)),
  db.select().from(ownerReferences).where(eq(ownerReferences.orgId, orgId)),
  db.select().from(productionPlants).where(eq(productionPlants.orgId, orgId)),
]);

const employeeSources = new Set(existingPeople.map(row => row.sourceId).filter(Boolean));
const employeeNumbers = new Set(existingPeople.map(row => row.employeeNo));
const missingPeople = people.filter(row => !employeeSources.has(row.id));
const peopleValues = missingPeople.map(row => {
  const auditedIndex = people.findIndex(candidate => candidate.id === row.id) + 1;
  let employeeNo = `V366-${String(auditedIndex).padStart(4, "0")}`;
  while (employeeNumbers.has(employeeNo)) employeeNo = `${employeeNo}-R`;
  employeeNumbers.add(employeeNo);
  return {
    orgId,
    employeeNo,
    sourceId: row.id,
    name: row.name,
    jobTitle: row.job.trim() || "À confirmer",
    department: "À confirmer",
    company: row.company,
    site: row.site || "À vérifier",
    email: null,
    verificationStatus: "needs_review" as const,
    source: `${row.source} · ${row.status}`,
    status: "inactive" as const,
  };
});

const barcodes = new Set(existingItems.map(row => row.barcode).filter(Boolean));
const missingItems = catalog.filter(row => !barcodes.has(row.barcode));
const itemValues = missingItems.map(row => ({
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

const ownerSources = new Set(existingOwners.map(row => row.sourceId));
const ownerValues = owners
  .filter(row => !ownerSources.has(row.id))
  .map(row => ({
    orgId,
    sourceId: row.id,
    company: row.company,
    displayName: row.display_name,
    relation: row.relation,
    sharePercent: row.share_percent,
    verificationStatus: "needs_review" as const,
    source: row.source,
    adminAccess: false,
  }));

const plantKeys = new Set(existingPlants.map(row => row.plantKey));
const plantValues = plants.filter(row => !plantKeys.has(row.plantKey)).map(row => ({ ...row, orgId }));

async function insertChunks<T>(values: T[], insert: (chunk: T[]) => Promise<unknown>) {
  for (let index = 0; index < values.length; index += 100)
    await insert(values.slice(index, index + 100));
}

await insertChunks(peopleValues, chunk => db.insert(employees).values(chunk));
await insertChunks(itemValues, chunk => db.insert(stockItems).values(chunk));
await insertChunks(ownerValues, chunk => db.insert(ownerReferences).values(chunk));
await insertChunks(plantValues, chunk => db.insert(productionPlants).values(chunk));

const inserted = {
  people: peopleValues.length,
  catalog: itemValues.length,
  original801: itemValues.filter(row => row.catalogStatus === "historical").length,
  review151: itemValues.filter(row => row.catalogStatus === "needs_review").length,
  owners: ownerValues.length,
  plants: plantValues.length,
};
if (Object.values(inserted).some(Boolean))
  await recordEvent({
    orgId,
    category: "integration",
    action: "V366_CANONICAL_IMPORT",
    entity: "organization",
    entityId: orgId,
    message: `V366: ${inserted.people} RH, ${inserted.catalog} articles, ${inserted.owners} gouvernance, ${inserted.plants} centrales proposées.`,
    metadata: inserted,
  });

const [finalPeople, finalItems, finalOwners, finalPlants] = await Promise.all([
  db.select({ id: employees.id }).from(employees).where(eq(employees.orgId, orgId)),
  db.select({ id: stockItems.id, catalogStatus: stockItems.catalogStatus, barcode: stockItems.barcode }).from(stockItems).where(eq(stockItems.orgId, orgId)),
  db.select({ id: ownerReferences.id }).from(ownerReferences).where(eq(ownerReferences.orgId, orgId)),
  db.select({ id: productionPlants.id }).from(productionPlants).where(eq(productionPlants.orgId, orgId)),
]);
console.log(JSON.stringify({
  organization: { id: organization.id, name: organization.name },
  inserted,
  totals: {
    people: finalPeople.length,
    catalog: finalItems.length,
    historical: finalItems.filter(row => row.catalogStatus === "historical").length,
    needsReview: finalItems.filter(row => row.catalogStatus === "needs_review").length,
    uniqueBarcodes: new Set(finalItems.map(row => row.barcode).filter(Boolean)).size,
    owners: finalOwners.length,
    plants: finalPlants.length,
  },
}, null, 2));
process.exit(0);
