import { z } from "zod";
import { bootstrapSchema } from "~/@schema/bootstrap";

export const routeMethodSchema = z.object({
  status: z
    .object({
      success: z.number().default(200),
      unknownError: z.number().default(500),
    })
    .default(Object.create({})),
  response: z.string(),
  handlers: z.array(
    z.object({
      name: z.string(),
      inputs: z.array(z.tuple([z.string(), z.string()])),
    })
  ),
});

export const routeSchema = z.record(z.enum(["GET"]), routeMethodSchema);

export const serverSchema = z.object({
  ...bootstrapSchema.shape.service.shape,
  port: z.number().default(8080),
  headers: z.object({
    trace: z.object({
      key: z.string().default("X-Request-ID"),
    }),
  }),
  routes: z.record(z.string(), routeSchema),
});