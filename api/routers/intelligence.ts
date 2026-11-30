import { and, desc, eq, like, or } from "drizzle-orm";
import { z } from "zod";
import { createRouter } from "../middleware";
import { protectedQuery as publicQuery } from "../access";
import { getDb } from "../queries/connection";
import {
  employees,
  equipmentResources,
  ownerReferences,
  productionBatches,
  productionPlants,
  stockItems,
  workflows,
} from "@db/schema";
import { requireAuth } from "../local-auth";

export const intelligenceRouter = createRouter({
  search: publicQuery
    .input(z.object({ query: z.string().trim().min(2).max(120) }))
    .query(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      const q = `%${input.query.replaceAll("%", "\\%").replaceAll("_", "\\_")}%`;
      const db = getDb();
      const [items, people, resources, batches, owners, tasks] = await Promise.all([
        db
          .select()
          .from(stockItems)
          .where(
            and(
              eq(stockItems.orgId, session.orgId),
              or(
                like(stockItems.designation, q),
                like(stockItems.reference, q),
                like(stockItems.barcode, q),
                like(stockItems.category, q),
                like(stockItems.subcategory, q)
              )
            )
          )
          .limit(8),
        db
          .select()
          .from(employees)
          .where(
            and(
              eq(employees.orgId, session.orgId),
              or(
                like(employees.name, q),
                like(employees.jobTitle, q),
                like(employees.employeeNo, q),
                like(employees.company, q),
                like(employees.site, q)
              )
            )
          )
          .limit(8),
        db
          .select()
          .from(equipmentResources)
          .where(
            and(
              eq(equipmentResources.orgId, session.orgId),
              or(
                like(equipmentResources.name, q),
                like(equipmentResources.resourceNo, q),
                like(equipmentResources.site, q)
              )
            )
          )
          .limit(8),
        db
          .select({ batch: productionBatches, plant: productionPlants.label })
          .from(productionBatches)
          .innerJoin(productionPlants, eq(productionPlants.id, productionBatches.plantId))
          .where(
            and(
              eq(productionBatches.orgId, session.orgId),
              or(
                like(productionBatches.formulaCode, q),
                like(productionBatches.clientName, q),
                like(productionBatches.deliveryRef, q),
                like(productionPlants.label, q)
              )
            )
          )
          .orderBy(desc(productionBatches.id))
          .limit(8),
        db
          .select()
          .from(ownerReferences)
          .where(
            and(
              eq(ownerReferences.orgId, session.orgId),
              or(
                like(ownerReferences.displayName, q),
                like(ownerReferences.company, q),
                like(ownerReferences.relation, q)
              )
            )
          )
          .limit(8),
        db
          .select()
          .from(workflows)
          .where(
            and(
              eq(workflows.orgId, session.orgId),
              or(like(workflows.title, q), like(workflows.assignee, q))
            )
          )
          .limit(8),
      ]);
      const results = [
        ...items.map(row => ({
          id: `stock-${row.id}`,
          type: "stock",
          title: row.designation,
          detail: `${row.barcode || "—"} · ${row.reference} · ${row.stockTracked ? `${row.quantity} ${row.unit}` : "Inventaire à confirmer"}`,
          target: "stock",
        })),
        ...people.map(row => ({
          id: `person-${row.id}`,
          type: "person",
          title: row.name,
          detail: `${row.jobTitle} · ${row.company} · ${row.site}${row.verificationStatus === "needs_review" ? " · À vérifier" : ""}`,
          target: "people",
        })),
        ...resources.map(row => ({
          id: `resource-${row.id}`,
          type: "equipment",
          title: row.name,
          detail: `${row.resourceNo} · ${row.kind} · ${row.site}`,
          target: "equipment",
        })),
        ...batches.map(row => ({
          id: `batch-${row.batch.id}`,
          type: "production",
          title: `${row.plant} · ${row.batch.formulaCode}`,
          detail: `${row.batch.productionDate} · ${row.batch.volumeM3} m³ · ${row.batch.deliveryRef || "Sans BL"}`,
          target: "production",
        })),
        ...owners.map(row => ({
          id: `owner-${row.id}`,
          type: "governance",
          title: row.displayName,
          detail: `${row.company} · ${row.relation} · ${row.verificationStatus}`,
          target: "owners",
        })),
        ...tasks.map(row => ({
          id: `workflow-${row.id}`,
          type: "workflow",
          title: row.title,
          detail: `${row.module} · ${row.status} · ${row.assignee || "Non assigné"}`,
          target: "workflow",
        })),
      ];
      return {
        query: input.query,
        results,
        counts: {
          stock: items.length,
          people: people.length,
          equipment: resources.length,
          production: batches.length,
          governance: owners.length,
          workflow: tasks.length,
        },
        generatedAt: new Date(),
      };
    }),
});
