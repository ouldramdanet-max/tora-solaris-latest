import { getDb } from "./queries/connection";
import { events } from "@db/schema";

export async function recordEvent(input: {
  orgId: number;
  userId?: number;
  category: string;
  action: string;
  entity: string;
  entityId?: string | number;
  message: string;
  metadata?: Record<string, unknown>;
}) {
  await getDb().insert(events).values({
    orgId: input.orgId,
    userId: input.userId,
    category: input.category,
    action: input.action,
    entity: input.entity,
    entityId: input.entityId == null ? undefined : String(input.entityId),
    message: input.message,
    metadata: input.metadata,
  });
}
