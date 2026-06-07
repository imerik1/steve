import { Optional } from "languify.js/java";
import pino from "pino";
import { bootstrapSchema } from "~/@schema/bootstrap";
import { envSchema } from "~/@schema/env";
import type { Context } from "~/@types/context";
import { readJsonAndValidate } from "~/utils/read-file";
import type { DynamicImport } from "./@types/dynamics";

async function bootstrap() {
  const ctx = {
    application: Object.create({}),
    system: {
      env: Object.freeze(envSchema.parse(process.env)),
      payload: {},
      logger: Object.create({}),
      handlers: Object.create({}),
    },
  } satisfies Context<unknown>;

  const { default: dynamics } = (await import("~/@dynamics")) as unknown as {
    default: DynamicImport;
  };

  const payload = await readJsonAndValidate(bootstrapSchema, ctx.system.env.PAYLOAD_PATH);
  const logger = pino({
    level: ctx.system.env.SYSTEM_LOG_LEVEL,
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

  ctx.system.logger.trace(`Loaded ${payload.service.kind} service`);

  for (const handlerName of payload.handlers) {
    ctx.system.logger.trace(`Loading handler ${handlerName}`);
    const handler = Optional.ofNullable(dynamics.handlers[handlerName]).orElseThrow(() => {
      const msg = "Handler not found";
      ctx.system.logger.error(msg);
      throw new Error(msg);
    });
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

  const service = Optional.ofNullable(dynamics.services[payload.service.kind]).orElseThrow(() => {
    const msg = "Service not found";
    ctx.system.logger.error(msg);
    throw new Error(msg);
  });

  await service.validate(ctx);
  await service.execute(ctx);
}

await bootstrap();