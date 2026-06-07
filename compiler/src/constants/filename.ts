import path, { dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const __FILENAME = fileURLToPath(import.meta.url);
export const __DIRNAME = dirname(
  __FILENAME.endsWith(".ts") ? path.resolve(__FILENAME, "..") : __FILENAME
);