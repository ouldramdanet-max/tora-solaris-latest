import { createRouter, publicQuery } from "./middleware";
import { authRouter } from "./routers/auth";
import { identityRouter } from "./routers/identity-engine";
import { workspaceRouter } from "./routers/workspace";
import { stockRouter } from "./routers/stock";
import { peopleRouter, workflowRouter } from "./routers/operations";
import { connectRouter } from "./routers/connect";
import { productionRouter } from "./routers/production";
import { resourcesRouter } from "./routers/resources";
import { governanceRouter } from "./routers/governance";
import { intelligenceRouter } from "./routers/intelligence";
import { referenceImportsRouter } from "./routers/reference-imports";

export const appRouter = createRouter({
  ping: publicQuery.query(() => ({ ok: true, ts: Date.now() })),
  auth: authRouter,
  identity: identityRouter,
  workspace: workspaceRouter,
  stock: stockRouter,
  people: peopleRouter,
  workflow: workflowRouter,
  connect: connectRouter,
  production: productionRouter,
  resources: resourcesRouter,
  governance: governanceRouter,
  intelligence: intelligenceRouter,
  referenceImports: referenceImportsRouter,
});

export type AppRouter = typeof appRouter;

