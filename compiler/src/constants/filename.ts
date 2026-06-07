import { dirname, resolve } from "node:path";

export const __FILENAME = Bun.fileURLToPath(import.meta.url);
export const __DIRNAME = dirname(
  __FILENAME.endsWith(".ts") ? resolve(__FILENAME, "..") : __FILENAME
);