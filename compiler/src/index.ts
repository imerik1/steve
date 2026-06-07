import path from "node:path";
import pino from "pino";
import { bootstrapSchema } from "~/@schema/bootstrap";
import type { Context } from "~/@types/context";
import type { Handler } from "~/@types/handler";
import type { Service } from "~/@types/services";
import { __DIRNAME } from "~/constants/filename";
import { readJsonAndValidate } from "~/utils/read-file";

async function bootstrap() {
  const ctx = {
    application: Object.create({}),
    system: {
      payload: {
        filename: "payload.json",
      },
      logger: Object.create({}),
      handlers: Object.create({}),
    },
  } satisfies Context<unknown>;

  const payload = await readJsonAndValidate(bootstrapSchema, ctx.system.payload.filename);
  const logger = pino({
    level: process.env?.SYSTEM_LOG_LEVEL ?? "trace",
    base: {
      kind: "system",
      payload: {
        version: payload.version,
        handlers: payload.handlers,
        service: {
          kind: payload.service.kind,
        },
      },
    },
  });

  Object.assign(ctx.system, { logger });

  const { default: service }: { default: Service<unknown> } = await import(
    path.resolve(__DIRNAME, "services", payload.service.kind)
  );
  ctx.system.logger.trace(`Loaded ${payload.service.kind} service`);

  for (const handlerName of payload.handlers) {
    ctx.system.logger.trace(`Loading handler ${handlerName}`);
    const { default: handler }: { default: Handler<unknown> } = await import(
      path.resolve(__DIRNAME, "handlers", handlerName)
    );
    ctx.system.logger.trace(`Loaded handler ${handlerName}`);

    if (typeof handler.execute !== "function") {
      const msg = "Handler execute is not function";
      ctx.system.logger.error(msg);
      throw new Error(msg);
    }

    Object.assign(ctx.system.handlers, { [handlerName]: handler });
  }

  ctx.system.logger.trace("Locking system context");
  Object.freeze(ctx.system);

  await service.validate(ctx);
  await service.execute(ctx);
}

await bootstrap();