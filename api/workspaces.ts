import { eq } from "drizzle-orm";
import { getDb } from "./queries/connection";
import { dashboardConfigs } from "@db/schema";

/**
 * TORA UNIVERSAL — enterprise memberships.
 * Stored inside the user's own preferences document (reserved key), so the
 * existing schema and every organization's data stay strictly untouched.
 * Memberships only grant entry to workspaces the user explicitly created or
 * was given; every query remains org-scoped by the resolved session orgId.
 */
export type WorkspaceRole = "owner" | "admin" | "manager" | "member";
export type WorkspaceMembership = { orgId: number; role: WorkspaceRole };
export type WorkspaceState = {
  activeOrgId: number | null;
  memberships: WorkspaceMembership[];
};

export const WORKSPACE_CONFIG_KEY = "__toraWorkspaces";
const ROLES: WorkspaceRole[] = ["owner", "admin", "manager", "member"];

export async function readWorkspaceState(userId: number): Promise<WorkspaceState> {
  const rows = await getDb()
    .select({ config: dashboardConfigs.config })
    .from(dashboardConfigs)
    .where(eq(dashboardConfigs.userId, userId))
    .limit(1);
  const raw = (rows[0]?.config as Record<string, unknown> | undefined)?.[WORKSPACE_CONFIG_KEY] as
    | { activeOrgId?: unknown; memberships?: unknown }
    | undefined;
  const memberships: WorkspaceMembership[] = Array.isArray(raw?.memberships)
    ? raw.memberships
        .map(entry => entry as { orgId?: unknown; role?: unknown })
        .filter(
          (entry): entry is WorkspaceMembership =>
            typeof entry.orgId === "number" &&
            Number.isInteger(entry.orgId) &&
            entry.orgId > 0 &&
            ROLES.includes(entry.role as WorkspaceRole)
        )
    : [];
  const activeOrgId =
    typeof raw?.activeOrgId === "number" && Number.isInteger(raw.activeOrgId) && raw.activeOrgId > 0
      ? raw.activeOrgId
      : null;
  return { activeOrgId, memberships };
}

export function attachWorkspaceState(config: object, state: WorkspaceState): Record<string, unknown> {
  if (!state.activeOrgId && state.memberships.length === 0) return { ...config };
  return { ...config, [WORKSPACE_CONFIG_KEY]: state };
}

export async function writeWorkspaceState(userId: number, state: WorkspaceState) {
  const db = getDb();
  const rows = await db
    .select({ config: dashboardConfigs.config })
    .from(dashboardConfigs)
    .where(eq(dashboardConfigs.userId, userId))
    .limit(1);
  const current = (rows[0]?.config as Record<string, unknown> | undefined) ?? {};
  const config = { ...current, [WORKSPACE_CONFIG_KEY]: state };
  await db
    .insert(dashboardConfigs)
    .values({ userId, config })
    .onDuplicateKeyUpdate({ set: { config, updatedAt: new Date() } });
}
