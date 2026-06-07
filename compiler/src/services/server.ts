import { Optional } from "languify.js/java";
import pino from "pino";
import type z from "zod";
import { type routeMethodSchema, serverSchema } from "~/@schema/services/server";
import type { Context, ContextRequest } from "~/@types/context";
import type { Service } from "~/@types/services";
import { readJsonAndValidate } from "~/utils/read-file";

type Params = z.infer<typeof serverSchema>;
type RecursiveObject = Record<string, Record<string, unknown>>;

const buildResponse = (
  ctxRequest: ContextRequest<Params>,
  route: z.infer<typeof routeMethodSchema>
): Response => {
  const defaultResponse = {
    headers: { [ctxRequest.context.application.params.headers.trace.key]: ctxRequest.traceId },
  };
  const response = getValue(ctxRequest, route.response);

  if (typeof response === "object") {
    return Response.json(response, {
      ...defaultResponse,
      status: route.status.success,
    });
  }

  return new Response(String(response), {
    ...defaultResponse,
    status: route.status.success,
  });
};

const getValueInObject = (obj: RecursiveObject, key: string): RecursiveObject => {
  return obj[key] as RecursiveObject;
};

const getValue = (ctxRequest: ContextRequest<Params>, input: string) => {
  if (input.startsWith("{{") && input.endsWith("}}")) {
    ctxRequest.logger.trace(`Boilerplate variable detected: ${input}`);
    const sanitize = input.replaceAll("{{", "").replaceAll("}}", "").trim();
    const [_ctx, ...pipelines] = sanitize.split(".");
    let value: unknown = null;
    let currentObj = ctxRequest as unknown as RecursiveObject;

    for (let i = 0; i < pipelines.length; i++) {
      if (pipelines.at(-1) !== pipelines[i]) {
        currentObj = getValueInObject(currentObj, pipelines[i] || "");
        continue;
      }

      ctxRequest.logger.trace(`Getting variable ${input} value`);
      value = Optional.ofNullable(currentObj[pipelines[i] || ""]).orElseThrow(() => {
        const msg = `Boilerplate variable ${input} not found`;
        ctxRequest.logger.error(msg);
        return new Error(msg);
      });
    }

    return value;
  }

  return input;
};

async function buildRoute(ctx: Context<Params>): Promise<Bun.Serve.Routes<undefined, never>> {
  const routes = Object.create({});

  Object.entries(ctx.application.params.routes).forEach(([path, methods]) => {
    Object.entries(methods).forEach(([method, route]) => {
      for (const handlerRequest of route.handlers) {
        ctx.application.logger
          .child({ path, method })
          .trace(`Validating ${handlerRequest.name} handler`);
        Optional.ofNullable(ctx.system.handlers[handlerRequest.name]).orElseThrow(() => {
          const msg = "Handler not found";
          ctx.application.logger.child({ path, method }).error(msg);
          return new Error(msg);
        });
      }

      Object.assign(routes, {
        [path]: {
          [method]: async (req: Bun.BunRequest, server: Bun.Server<undefined>) => {
            const traceId =
              req.headers.get(ctx.application.params.headers.trace.key) || crypto.randomUUID();
            const ctxRequest = {
              route: route,
              request: req,
              server: server,
              context: ctx,
              traceId,
              logger: pino({
                level: ctx.application.logger.level,
                base: { path, method, kind: "request", traceId },
              }),
              handlers: Object.create({}),
            } satisfies ContextRequest<Params>;

            for (const handlerRequest of route.handlers) {
              const handler = Optional.ofNullable(
                ctxRequest.context.system.handlers[handlerRequest.name]
              ).orElseThrow(() => {
                const msg = "Handler not found";
                ctx.application.logger.child({ path, method }).error(msg);
                return new Error(msg);
              });

              const inputRequest = Object.create({});

              ctxRequest.logger.trace(`Computing inputs to ${handlerRequest.name} handler`);
              for (const [key, value] of handlerRequest.inputs) {
                Object.assign(inputRequest, { [key]: getValue(ctxRequest, value) });
              }

              ctxRequest.logger.trace(`Executing ${handlerRequest.name} handler`);
              await handler.execute(ctxRequest, inputRequest);
            }

            return buildResponse(ctxRequest, route);
          },
        },
      });
    });
  });

  return routes;
}

async function validate(ctx: Context<Params>) {
  const params = await readJsonAndValidate(
    serverSchema,
    ctx.system.payload.filename,
    (data) => data.service
  );
  ctx.system.logger.trace("Read parameters service");
  Object.assign(ctx.application, { params });
  return params;
}

const execute = async function createServer(ctx: Context<Params>) {
  Object.assign(ctx.application, {
    logger: pino({
      level: process.env?.LOG_LEVEL ?? "info",
      base: {
        kind: "server",
      },
    }),
  });

  const routes = Object.freeze(await buildRoute(ctx));
  const server = Bun.serve({
    port: ctx.application.params.port,
    routes,
  });

  ctx.application.logger.info(`Server running at ${server.url}`);
};

export default {
  validate,
  execute,
} satisfies Service<Params>;