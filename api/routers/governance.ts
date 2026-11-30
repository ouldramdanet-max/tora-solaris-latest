import { and, desc, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createRouter } from "../middleware";
import { protectedQuery as publicQuery } from "../access";
import { getDb } from "../queries/connection";
import {
  cameraRegistry,
  employees,
  ownerReferences,
  productionPlants,
  stockItems,
} from "@db/schema";
import { requireAdmin, requireAuth } from "../local-auth";
import { recordEvent } from "../audit";

const verification = z.enum(["verified", "needs_review"]);
const safeRegistryText = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .refine(value => !/(?:https?:\/\/|www\.|\b(?:\d{1,3}\.){3}\d{1,3}\b|\b(?:password|passwd|mot\s*de\s*passe|كلمة\s*(?:السر|المرور)|secret|token|api[_ -]?key)\b)/i.test(value), {
      message: "N’enregistrez ni adresse réseau, ni lien, ni identifiant secret.",
    });

export const governanceRouter = createRouter({
  owners: publicQuery.query(async ({ ctx }) => {
    const session = await requireAuth(ctx.req);
    return getDb()
      .select()
      .from(ownerReferences)
      .where(eq(ownerReferences.orgId, session.orgId))
      .orderBy(ownerReferences.company, ownerReferences.displayName)
      .limit(500);
  }),

  createOwner: publicQuery
    .input(
      z.object({
        company: z.string().trim().min(2).max(100),
        displayName: z.string().trim().min(2).max(160),
        relation: z.string().trim().min(2).max(140),
        sharePercent: z.number().finite().min(0).max(100).nullable().default(null),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      requireAdmin(session);
      const sourceId = `native-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const [created] = await getDb()
        .insert(ownerReferences)
        .values({
          ...input,
          sourceId,
          orgId: session.orgId,
          verificationStatus: "needs_review",
          source: "TORA NEXUS · déclaration à vérifier",
          adminAccess: false,
        })
        .$returningId();
      await recordEvent({
        orgId: session.orgId,
        userId: session.id,
        category: "governance",
        action: "OWNER_REFERENCE_CREATED",
        entity: "owner_reference",
        entityId: created.id,
        message: `${input.displayName} · ${input.company} · à vérifier`,
      });
      return { id: created.id };
    }),

  verifyOwner: publicQuery
    .input(z.object({ id: z.number().int().positive(), verificationStatus: verification }))
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      requireAdmin(session);
      const result = await getDb()
        .update(ownerReferences)
        .set({ verificationStatus: input.verificationStatus, adminAccess: false })
        .where(
          and(
            eq(ownerReferences.id, input.id),
            eq(ownerReferences.orgId, session.orgId)
          )
        );
      if (!result[0].affectedRows)
        throw new TRPCError({ code: "NOT_FOUND", message: "Référence propriétaire introuvable." });
      await recordEvent({
        orgId: session.orgId,
        userId: session.id,
        category: "governance",
        action: "OWNER_VERIFICATION",
        entity: "owner_reference",
        entityId: input.id,
        message: `Propriétaire #${input.id} · ${input.verificationStatus} · aucun accès ajouté`,
      });
      return { ok: true };
    }),

  cameras: publicQuery.query(async ({ ctx }) => {
    const session = await requireAuth(ctx.req);
    return getDb()
      .select()
      .from(cameraRegistry)
      .where(eq(cameraRegistry.orgId, session.orgId))
      .orderBy(desc(cameraRegistry.createdAt))
      .limit(1000);
  }),

  createCamera: publicQuery
    .input(
      z.object({
        company: safeRegistryText(100).default("BETOBAG"),
        site: safeRegistryText(120),
        name: safeRegistryText(120),
        kind: safeRegistryText(60),
        zone: safeRegistryText(160),
        note: z
          .string()
          .trim()
          .max(500)
          .refine(value => !/(?:https?:\/\/|www\.|\b(?:\d{1,3}\.){3}\d{1,3}\b|\b(?:password|passwd|mot\s*de\s*passe|كلمة\s*(?:السر|المرور)|secret|token|api[_ -]?key)\b)/i.test(value), {
            message: "N’enregistrez ni adresse réseau, ni lien, ni identifiant secret.",
          })
          .optional(),
        status: z.enum(["planned", "active", "inactive"]).default("planned"),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      const [created] = await getDb()
        .insert(cameraRegistry)
        .values({
          ...input,
          note: input.note || null,
          orgId: session.orgId,
          createdBy: session.id,
        })
        .$returningId();
      await recordEvent({
        orgId: session.orgId,
        userId: session.id,
        category: "surveillance",
        action: "CAMERA_REGISTERED",
        entity: "camera_registry",
        entityId: created.id,
        message: `${input.name} · ${input.site} · ${input.zone} · registre uniquement`,
      });
      return { id: created.id };
    }),

  updateCameraStatus: publicQuery
    .input(
      z.object({
        id: z.number().int().positive(),
        status: z.enum(["planned", "active", "inactive"]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      const result = await getDb()
        .update(cameraRegistry)
        .set({ status: input.status, updatedAt: new Date() })
        .where(
          and(
            eq(cameraRegistry.id, input.id),
            eq(cameraRegistry.orgId, session.orgId)
          )
        );
      if (!result[0].affectedRows)
        throw new TRPCError({ code: "NOT_FOUND", message: "Caméra introuvable." });
      await recordEvent({
        orgId: session.orgId,
        userId: session.id,
        category: "surveillance",
        action: "CAMERA_STATUS",
        entity: "camera_registry",
        entityId: input.id,
        message: `Caméra #${input.id} · ${input.status} · aucun flux connecté`,
      });
      return { ok: true };
    }),

  dataQuality: publicQuery.query(async ({ ctx }) => {
    const session = await requireAuth(ctx.req);
    const db = getDb();
    const [people, items, owners, plants] = await Promise.all([
      db.select().from(employees).where(eq(employees.orgId, session.orgId)),
      db.select().from(stockItems).where(eq(stockItems.orgId, session.orgId)),
      db.select().from(ownerReferences).where(eq(ownerReferences.orgId, session.orgId)),
      db.select().from(productionPlants).where(eq(productionPlants.orgId, session.orgId)),
    ]);
    const counts = {
      people: people.length,
      peopleReview: people.filter(row => row.verificationStatus === "needs_review").length,
      missingJobs: people.filter(row => !row.jobTitle.trim() || /^à confirmer$/i.test(row.jobTitle.trim())).length,
      sitesReview: people.filter(row => /à vérifier|à confirmer/i.test(row.site)).length,
      stock: items.length,
      stockHistorical: items.filter(row => row.catalogStatus === "historical").length,
      stockReview: items.filter(row => row.catalogStatus === "needs_review").length,
      missingBarcodes: items.filter(row => !row.barcode).length,
      inventoryPending: items.filter(row => !row.stockTracked).length,
      ownersReview: owners.filter(row => row.verificationStatus === "needs_review").length,
      plantsReview: plants.filter(row => !row.active || /à confirmer/i.test(row.brand)).length,
    };
    const checks = [
      { id: "rh-verification", target: "people", count: counts.peopleReview, label: "References RH à vérifier", severity: "review" },
      { id: "rh-jobs", target: "people", count: counts.missingJobs, label: "Fonctions à confirmer", severity: "review" },
      { id: "rh-sites", target: "people", count: counts.sitesReview, label: "Sites RH à vérifier", severity: "review" },
      { id: "stock-catalog", target: "stock", count: counts.stockReview, label: "Articles du catalogue à classer", severity: "review" },
      { id: "stock-inventory", target: "stock", count: counts.inventoryPending, label: "Articles sans inventaire confirmé", severity: "info" },
      { id: "stock-barcodes", target: "stock", count: counts.missingBarcodes, label: "Codes-barres manquants", severity: "review" },
      { id: "owners", target: "owners", count: counts.ownersReview, label: "References de gouvernance à vérifier", severity: "review" },
      { id: "plants", target: "production", count: counts.plantsReview, label: "Centrales ou marques à confirmer", severity: "review" },
    ];
    return { counts, checks, generatedAt: new Date() };
  }),
});
