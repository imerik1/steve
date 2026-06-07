import { z } from "zod";

export const bootstrapSchema = z.object({
  version: z.number(),
  service: z.object({
    kind: z.enum(["server"]),
  }),
  handlers: z.array(z.string()),
});