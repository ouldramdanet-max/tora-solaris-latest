import { and, desc, eq, gte, lte } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createRouter } from "../middleware";
import { protectedQuery as publicQuery } from "../access";
import { getDb } from "../queries/connection";
import { productionBatches, productionPlants } from "@db/schema";
import { requireAdmin, requireAuth } from "../local-auth";
import { recordEvent } from "../audit";

const dateInput = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const quantity = z.number().finite().min(0).max(100000000);

export const productionRouter = createRouter({
  overview: publicQuery
    .input(
      z.object({ from: dateInput.optional(), to: dateInput.optional() })
    )
    .query(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      const db = getDb();
      const filters = [eq(productionBatches.orgId, session.orgId)];
      if (input.from) filters.push(gte(productionBatches.productionDate, input.from));
      if (input.to) filters.push(lte(productionBatches.productionDate, input.to));
      const [plants, rows] = await Promise.all([
        db
          .select()
          .from(productionPlants)
          .where(eq(productionPlants.orgId, session.orgId))
          .orderBy(productionPlants.site, productionPlants.label),
        db
          .select({ batch: productionBatches, plant: productionPlants.label, site: productionPlants.site })
          .from(productionBatches)
          .innerJoin(productionPlants, eq(productionPlants.id, productionBatches.plantId))
          .where(and(...filters))
          .orderBy(desc(productionBatches.productionDate), desc(productionBatches.id))
          .limit(500),
      ]);
      const batches = rows.map(row => ({ ...row.batch, plant: row.plant, site: row.site }));
      return {
        plants,
        batches,
        totals: {
          batches: batches.length,
          volumeM3: batches.reduce((sum, row) => sum + row.volumeM3, 0),
          cementKg: batches.reduce((sum, row) => sum + row.cementKg, 0),
          sandKg: batches.reduce((sum, row) => sum + row.sandKg, 0),
          gravelKg: batches.reduce((sum, row) => sum + row.gravelKg, 0),
        },
      };
    }),

  createPlant: publicQuery
    .input(
      z.object({
        label: z.string().trim().min(2).max(160),
        site: z.string().trim().min(2).max(120),
        brand: z.string().trim().min(2).max(120).default("À confirmer"),
        active: z.boolean().default(false),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      requireAdmin(session);
      const plantKey = `PLANT-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const [created] = await getDb()
        .insert(productionPlants)
        .values({ ...input, plantKey, orgId: session.orgId, source: "TORA NEXUS" })
        .$returningId();
      await recordEvent({
        orgId: session.orgId,
        userId: session.id,
        category: "production",
        action: "PLANT_CREATED",
        entity: "production_plant",
        entityId: created.id,
        message: `${input.label} · ${input.site}`,
      });
      return { id: created.id };
    }),

  updatePlant: publicQuery
    .input(
      z.object({
        id: z.number().int().positive(),
        label: z.string().trim().min(2).max(160),
        brand: z.string().trim().min(2).max(120),
        active: z.boolean(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      requireAdmin(session);
      await getDb()
        .update(productionPlants)
        .set({ label: input.label, brand: input.brand, active: input.active })
        .where(and(eq(productionPlants.id, input.id), eq(productionPlants.orgId, session.orgId)));
      await recordEvent({
        orgId: session.orgId,
        userId: session.id,
        category: "production",
        action: "PLANT_UPDATED",
        entity: "production_plant",
        entityId: input.id,
        message: `Centrale #${input.id} · ${input.active ? "active" : "inactive"}`,
      });
      return { ok: true };
    }),

  createBatch: publicQuery
    .input(
      z.object({
        plantId: z.number().int().positive(),
        productionDate: dateInput,
        formulaCode: z.string().trim().min(1).max(60),
        volumeM3: z.number().finite().positive().max(10000),
        cementKg: quantity,
        sandKg: quantity,
        gravelKg: quantity,
        waterL: quantity,
        additivesL: quantity,
        clientName: z.string().trim().max(120).optional(),
        orderRef: z.string().trim().max(120).optional(),
        operatorName: z.string().trim().max(120).optional(),
        deliveryRef: z.string().trim().max(120).optional(),
        note: z.string().trim().max(2000).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      const db = getDb();
      const plants = await db
        .select()
        .from(productionPlants)
        .where(and(eq(productionPlants.id, input.plantId), eq(productionPlants.orgId, session.orgId)))
        .limit(1);
      if (!plants[0])
        throw new TRPCError({ code: "NOT_FOUND", message: "Centrale introuvable." });
      if (!plants[0].active)
        throw new TRPCError({ code: "BAD_REQUEST", message: "Activez la centrale après vérification avant d’enregistrer un lot." });
      const [created] = await db
        .insert(productionBatches)
        .values({
          ...input,
          orgId: session.orgId,
          createdBy: session.id,
          clientName: input.clientName || null,
          orderRef: input.orderRef || null,
          operatorName: input.operatorName || null,
          deliveryRef: input.deliveryRef || null,
          note: input.note || null,
          sourceType: "manual",
        })
        .$returningId();
      await recordEvent({
        orgId: session.orgId,
        userId: session.id,
        category: "production",
        action: "BATCH_CREATED",
        entity: "production_batch",
        entityId: created.id,
        message: `${plants[0].label} · ${input.formulaCode} · ${input.volumeM3} m³`,
        metadata: { productionDate: input.productionDate, deliveryRef: input.deliveryRef || null },
      });
      return { id: created.id };
    }),
});
