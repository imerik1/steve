import type { Context } from "./context";

export type Service<Params> = {
  validate: (ctx: Context<Params>) => Promise<Params>;
  execute: (ctx: Context<Params>) => Promise<void>;
};