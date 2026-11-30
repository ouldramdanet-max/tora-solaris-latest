import { and, desc, eq, isNull } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createRouter } from "../middleware";
import { protectedQuery as publicQuery } from "../access";
import { getDb } from "../queries/connection";
import { employees, equipmentAssignments, equipmentResources } from "@db/schema";
import { requireAdmin, requireAuth } from "../local-auth";
import { recordEvent } from "../audit";

const assignmentRoles = [
  "operator",
  "mechanic",
  "technician",
  "manager",
  "assigned",
  "member",
] as const;

export const resourcesRouter = createRouter({
  overview: publicQuery.query(async ({ ctx }) => {
    const session = await requireAuth(ctx.req);
    const db = getDb();
    const [resources, rows, people] = await Promise.all([
      db
        .select()
        .from(equipmentResources)
        .where(eq(equipmentResources.orgId, session.orgId))
        .orderBy(equipmentResources.kind, equipmentResources.name)
        .limit(1000),
      db
        .select({
          assignment: equipmentAssignments,
          employee: employees.name,
          employeeNo: employees.employeeNo,
          resource: equipmentResources.name,
          resourceNo: equipmentResources.resourceNo,
          resourceKind: equipmentResources.kind,
        })
        .from(equipmentAssignments)
        .innerJoin(employees, eq(employees.id, equipmentAssignments.employeeId))
        .innerJoin(
          equipmentResources,
          eq(equipmentResources.id, equipmentAssignments.resourceId)
        )
        .where(eq(equipmentAssignments.orgId, session.orgId))
        .orderBy(desc(equipmentAssignments.startedAt), desc(equipmentAssignments.id))
        .limit(1000),
      db
        .select({
          id: employees.id,
          name: employees.name,
          employeeNo: employees.employeeNo,
          jobTitle: employees.jobTitle,
        })
        .from(employees)
        .where(
          and(eq(employees.orgId, session.orgId), eq(employees.status, "active"))
        )
        .orderBy(employees.name)
        .limit(1000),
    ]);
    return {
      resources,
      people,
      assignments: rows.map(row => ({
        ...row.assignment,
        employee: row.employee,
        employeeNo: row.employeeNo,
        resource: row.resource,
        resourceNo: row.resourceNo,
        resourceKind: row.resourceKind,
      })),
    };
  }),

  createResource: publicQuery
    .input(
      z.object({
        resourceNo: z.string().trim().min(1).max(80),
        name: z.string().trim().min(2).max(180),
        kind: z.enum(["equipment", "site"]),
        site: z.string().trim().min(2).max(120),
        active: z.boolean().default(true),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      requireAdmin(session);
      const [created] = await getDb()
        .insert(equipmentResources)
        .values({ ...input, orgId: session.orgId })
        .$returningId();
      await recordEvent({
        orgId: session.orgId,
        userId: session.id,
        category: "equipment",
        action: "RESOURCE_CREATED",
        entity: "equipment_resource",
        entityId: created.id,
        message: `${input.resourceNo} · ${input.name} · ${input.kind}`,
      });
      return { id: created.id };
    }),

  updateResource: publicQuery
    .input(
      z.object({
        id: z.number().int().positive(),
        name: z.string().trim().min(2).max(180),
        site: z.string().trim().min(2).max(120),
        active: z.boolean(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      requireAdmin(session);
      const updated = await getDb()
        .update(equipmentResources)
        .set({ name: input.name, site: input.site, active: input.active })
        .where(
          and(
            eq(equipmentResources.id, input.id),
            eq(equipmentResources.orgId, session.orgId)
          )
        );
      if (!updated[0].affectedRows)
        throw new TRPCError({ code: "NOT_FOUND", message: "Ressource introuvable." });
      await recordEvent({
        orgId: session.orgId,
        userId: session.id,
        category: "equipment",
        action: "RESOURCE_UPDATED",
        entity: "equipment_resource",
        entityId: input.id,
        message: `Ressource #${input.id} · ${input.active ? "active" : "inactive"}`,
      });
      return { ok: true };
    }),

  assign: publicQuery
    .input(
      z.object({
        employeeId: z.number().int().positive(),
        resourceId: z.number().int().positive(),
        role: z.enum(assignmentRoles),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      const db = getDb();
      const [personRows, resourceRows] = await Promise.all([
        db
          .select()
          .from(employees)
          .where(
            and(
              eq(employees.id, input.employeeId),
              eq(employees.orgId, session.orgId)
            )
          )
          .limit(1),
        db
          .select()
          .from(equipmentResources)
          .where(
            and(
              eq(equipmentResources.id, input.resourceId),
              eq(equipmentResources.orgId, session.orgId)
            )
          )
          .limit(1),
      ]);
      const person = personRows[0];
      const resource = resourceRows[0];
      if (!person || !resource)
        throw new TRPCError({ code: "NOT_FOUND", message: "Collaborateur ou ressource introuvable." });
      if (person.status !== "active" || !resource.active)
        throw new TRPCError({ code: "BAD_REQUEST", message: "La personne et la ressource doivent être actives." });
      const allowed =
        resource.kind === "site"
          ? ["manager", "member", "assigned"]
          : ["operator", "mechanic", "technician", "manager", "assigned"];
      if (!allowed.includes(input.role))
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Le rôle ${input.role} n’est pas autorisé pour cette ressource.`,
        });
      const duplicate = await db
        .select({ id: equipmentAssignments.id })
        .from(equipmentAssignments)
        .where(
          and(
            eq(equipmentAssignments.orgId, session.orgId),
            eq(equipmentAssignments.employeeId, input.employeeId),
            eq(equipmentAssignments.resourceId, input.resourceId),
            eq(equipmentAssignments.role, input.role),
            isNull(equipmentAssignments.endedAt)
          )
        )
        .limit(1);
      if (duplicate.length)
        throw new TRPCError({ code: "CONFLICT", message: "Cette affectation active existe déjà." });
      const [created] = await db
        .insert(equipmentAssignments)
        .values({ ...input, orgId: session.orgId, createdBy: session.id })
        .$returningId();
      await recordEvent({
        orgId: session.orgId,
        userId: session.id,
        category: "equipment",
        action: "ASSIGNMENT_CREATED",
        entity: "equipment_assignment",
        entityId: created.id,
        message: `${person.name} → ${resource.name} · ${input.role}`,
      });
      return { id: created.id };
    }),

  endAssignment: publicQuery
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      const result = await getDb()
        .update(equipmentAssignments)
        .set({ endedAt: new Date() })
        .where(
          and(
            eq(equipmentAssignments.id, input.id),
            eq(equipmentAssignments.orgId, session.orgId),
            isNull(equipmentAssignments.endedAt)
          )
        );
      if (!result[0].affectedRows)
        throw new TRPCError({ code: "NOT_FOUND", message: "Affectation active introuvable." });
      await recordEvent({
        orgId: session.orgId,
        userId: session.id,
        category: "equipment",
        action: "ASSIGNMENT_ENDED",
        entity: "equipment_assignment",
        entityId: input.id,
        message: `Affectation #${input.id} clôturée.`,
      });
      return { ok: true };
    }),
});
