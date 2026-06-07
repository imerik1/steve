import { resolve } from "node:path";
import { z } from "zod";
import { __DIRNAME } from "~/constants/filename";

export const envSchema = z.object({
  PAYLOAD_PATH: z.string().default(resolve(__DIRNAME, "payload.json")),
  SYSTEM_LOG_LEVEL: z.string().default("error"),
  LOG_LEVEL: z.string().default("info"),
});