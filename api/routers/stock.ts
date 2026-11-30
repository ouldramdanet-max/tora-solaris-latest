import { and, desc, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createRouter } from "../middleware";
import { protectedQuery as publicQuery } from "../access";
import { getDb } from "../queries/connection";
import { stockItems, stockMovements, users } from "@db/schema";
import { requireAdmin, requireAuth } from "../local-auth";
import { recordEvent } from "../audit";
import { restoreBetobagCatalog } from "../canonical-catalog";

export const stockRouter = createRouter({
  items: publicQuery.query(async ({ ctx }) => {
    const session = await requireAuth(ctx.req);
    return getDb()
      .select()
      .from(stockItems)
      .where(eq(stockItems.orgId, session.orgId))
      .orderBy(stockItems.reference, stockItems.designation)
      .limit(10000);
  }),

  movements: publicQuery.query(async ({ ctx }) => {
    const session = await requireAuth(ctx.req);
    const rows = await getDb()
      .select({
        movement: stockMovements,
        item: stockItems.designation,
        reference: stockItems.reference,
        actor: users.name,
      })
      .from(stockMovements)
      .innerJoin(stockItems, eq(stockItems.id, stockMovements.itemId))
      .leftJoin(users, eq(users.id, stockMovements.actorId))
      .where(eq(stockMovements.orgId, session.orgId))
      .orderBy(desc(stockMovements.createdAt))
      .limit(150);
    return rows.map(row => ({
      ...row.movement,
      item: row.item,
      reference: row.reference,
      actor: row.actor,
    }));
  }),

  restoreCanonicalCatalog: publicQuery.mutation(async ({ ctx }) => {
    const session = await requireAuth(ctx.req);
    requireAdmin(session);
    return restoreBetobagCatalog(session.orgId, session.id);
  }),

  createItem: publicQuery
    .input(
      z.object({
        reference: z.string().trim().min(2).max(100),
        designation: z.string().trim().min(2).max(240),
        category: z.string().trim().min(1).max(100),
        subcategory: z.string().trim().max(160).optional(),
        barcode: z.string().trim().max(60).optional(),
        unit: z.string().trim().min(1).max(24),
        quantity: z.number().int().min(0).max(100000000),
        minStock: z.number().int().min(0).max(100000000),
        site: z.string().trim().min(2).max(120),
        familyCode: z.string().trim().max(20).optional(),
        subfamilyCode: z.string().trim().max(30).optional(),
        categoryCode: z.string().trim().max(40).optional(),
        categoryLabel: z.string().trim().max(180).optional(),
        supplierReference: z.string().trim().max(180).optional(),
        buyer: z.string().trim().max(140).optional(),
        supplier: z.string().trim().max(180).optional(),
        assignment: z.string().trim().max(140).optional(),
        oldFamily: z.string().trim().max(160).optional(),
        oldSubfamily: z.string().trim().max(160).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      const existing = await getDb()
        .select({ id: stockItems.id })
        .from(stockItems)
        .where(
          and(
            eq(stockItems.orgId, session.orgId),
            eq(stockItems.reference, input.reference),
            eq(stockItems.designation, input.designation)
          )
        )
        .limit(1);
      if (existing.length)
        throw new TRPCError({
          code: "CONFLICT",
          message: "Cette variante existe déjà dans le catalogue.",
        });
      if (input.barcode) {
        const barcodeUsed = await getDb()
          .select({ id: stockItems.id })
          .from(stockItems)
          .where(
            and(
              eq(stockItems.orgId, session.orgId),
              eq(stockItems.barcode, input.barcode)
            )
          )
          .limit(1);
        if (barcodeUsed.length)
          throw new TRPCError({
            code: "CONFLICT",
            message: "Ce code-barres est déjà attribué à un article.",
          });
      }
      const [created] = await getDb()
        .insert(stockItems)
        .values({
          reference: input.reference,
          designation: input.designation,
          category: input.category,
          subcategory: input.subcategory || null,
          barcode: input.barcode || null,
          unit: input.unit,
          quantity: input.quantity,
          minStock: input.minStock,
          site: input.site,
          sourceData: {
            familyCode: input.familyCode || "",
            subfamilyCode: input.subfamilyCode || "",
            categoryCode: input.categoryCode || "",
            categoryLabel: input.categoryLabel || "",
            supplierReference: input.supplierReference || "",
            buyer: input.buyer || "",
            supplier: input.supplier || "",
            assignment: input.assignment || "",
            oldFamily: input.oldFamily || "",
            oldSubfamily: input.oldSubfamily || "",
          },
          orgId: session.orgId,
          catalogStatus: "native",
          stockTracked: true,
        })
        .$returningId();
      await recordEvent({
        orgId: session.orgId,
        userId: session.id,
        category: "stock",
        action: "ITEM_CREATED",
        entity: "stock_item",
        entityId: created.id,
        message: `${input.designation} ajouté avec ${input.quantity} ${input.unit}.`,
        metadata: { reference: input.reference },
      });
      return { id: created.id };
    }),

  addMovement: publicQuery
    .input(
      z.object({
        itemId: z.number().int().positive(),
        type: z.enum(["entry", "exit", "transfer", "adjustment"]),
        quantity: z.number().int().min(0).max(100000000),
        fromSite: z.string().trim().max(120).optional(),
        toSite: z.string().trim().max(120).optional(),
        note: z.string().trim().max(500).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      if (input.type !== "adjustment" && input.quantity === 0)
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "La quantité doit être supérieure à zéro.",
        });
      const result = await getDb().transaction(async tx => {
        const rows = await tx
          .select()
          .from(stockItems)
          .where(
            and(
              eq(stockItems.id, input.itemId),
              eq(stockItems.orgId, session.orgId)
            )
          )
          .limit(1);
        const item = rows[0];
        if (!item)
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Article introuvable.",
          });
        const nextQuantity =
          input.type === "entry"
            ? item.quantity + input.quantity
            : input.type === "exit"
              ? item.quantity - input.quantity
              : input.type === "adjustment"
                ? input.quantity
                : item.quantity;
        if (nextQuantity < 0)
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: `Stock insuffisant : ${item.quantity} ${item.unit} disponible(s).`,
          });
        await tx
          .update(stockItems)
          .set({
            quantity: nextQuantity,
            stockTracked: true,
            site:
              input.type === "transfer" && input.toSite
                ? input.toSite
                : item.site,
            updatedAt: new Date(),
          })
          .where(eq(stockItems.id, item.id));
        const [movement] = await tx
          .insert(stockMovements)
          .values({
            orgId: session.orgId,
            itemId: item.id,
            type: input.type,
            quantity: input.quantity,
            fromSite: input.fromSite || item.site,
            toSite: input.toSite,
            note: input.note,
            actorId: session.id,
          })
          .$returningId();
        return { movementId: movement.id, item, nextQuantity };
      });
      await recordEvent({
        orgId: session.orgId,
        userId: session.id,
        category: "stock",
        action: `STOCK_${input.type.toUpperCase()}`,
        entity: "stock_item",
        entityId: input.itemId,
        message: `${result.item.designation} · ${input.type} ${input.quantity} ${result.item.unit} · solde ${result.nextQuantity}`,
        metadata: { movementId: result.movementId },
      });
      return result;
    }),
});
