import type { z } from "zod";
import type { $ZodType, $ZodTypeInternals } from "zod/v4/core";

export async function readJsonAndValidate<
  Schema extends Readonly<{
    [k: string]: $ZodType<unknown, unknown, $ZodTypeInternals<unknown, unknown>>;
  }>,
>(
  zod: z.ZodObject<Schema>,
  pathname: string,
  // biome-ignore lint/suspicious/noExplicitAny: refining
  refine: (data: any) => any = (data) => data
): Promise<ReturnType<z.ZodObject<Schema>["parse"]>> {
  const data = await import(pathname, { with: { type: "json" } });
  return zod.parse(refine(data?.default ?? data));
}