import type { ContextRequest } from "./context";

export type Handler<Input> = {
  execute: (ctx: ContextRequest<unknown>, params: Input) => Promise<void>;
};