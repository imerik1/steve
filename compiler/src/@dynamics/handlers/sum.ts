import { Result } from "languify.js/rust";
import { z } from "zod";
import type { ContextRequest } from "~/@types/context";
import type { Handler } from "~/@types/handler";

const sumSchema = z.object({
  a: z.coerce.number(),
  b: z.coerce.number(),
});

type SumParams = z.infer<typeof sumSchema>;

async function execute(ctx: ContextRequest<unknown>, params: SumParams) {
  try {
    const data = sumSchema.parse(params);
    ctx.logger.child({ data }).info("Estou somando os dois valores");
    ctx.handlers.sum = await Result.ok(data.a + data.b);
  } catch (err) {
    ctx.handlers.sum = await Result.error(err);
  }
}

const sum = { execute } satisfies Handler<SumParams>;

export default sum;