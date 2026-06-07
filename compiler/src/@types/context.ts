import type { Result } from "languify.js/rust";
import type pino from "pino";
import type z from "zod";
import type { envSchema } from "~/@schema/env";
import type { routeMethodSchema } from "~/@schema/services/server";
import type { Handler } from "./handler";

type ContextApplication<Params> = {
  params: Params;
  logger: pino.Logger<never, boolean>;
};

type ContextSystem = {
  payload: {};
  logger: pino.Logger<never, boolean>;
  handlers: Record<string, Handler<unknown>>;
  env: z.infer<typeof envSchema>;
};

export type Context<Params> = {
  application: ContextApplication<Params>;
  system: Readonly<ContextSystem>;
};

export type ContextRequest<ContextParams> = {
  route: z.infer<typeof routeMethodSchema>;
  request: Bun.BunRequest;
  traceId: string;
  logger: pino.Logger<never, boolean>;
  server: Bun.Server<undefined>;
  context: Readonly<Context<ContextParams>>;
  handlers: Record<string, Result<unknown, unknown>>;
};