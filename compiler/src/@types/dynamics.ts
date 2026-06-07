import type { Handler } from "./handler";
import type { Service } from "./services";

export type DynamicImport = {
  services: Record<string, Service<unknown>>;
  handlers: Record<string, Handler<unknown>>;
};