import { readdir, writeFile } from "node:fs/promises";
import { dirname, extname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const outputFile = join(__dirname, "index.ts");
const supportedExtensions = new Set([".ts", ".tsx", ".js", ".jsx", ".mts", ".cts"]);
const ignoredFiles = new Set(["index.ts", "generate.ts"]);

async function getFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const fullPath = join(dir, entry.name);

      if (entry.isDirectory()) {
        return getFiles(fullPath);
      }

      if (!supportedExtensions.has(extname(entry.name)) || ignoredFiles.has(entry.name)) {
        return [];
      }

      return [fullPath];
    })
  );

  return files.flat().sort((left, right) => left.localeCompare(right));
}

function buildTree(files: string[]) {
  // biome-ignore lint/suspicious/noExplicitAny: Record can be a recursive record
  const tree = {} as Record<string, any>;

  for (const file of files) {
    const relativePath = relative(__dirname, file).replaceAll(sep, "/");
    const extension = extname(relativePath);
    const pathname = relativePath.slice(0, -extension.length);
    const segments = pathname.split("/");
    let node = tree;

    for (let index = 0; index < segments.length; index++) {
      const segment = segments[index] || "";
      const isLeaf = index === segments.length - 1;

      if (isLeaf) {
        node[segment] = `(await import("~/@dynamics/${pathname}")).default`;
      } else {
        node[segment] ??= {};
        node = node[segment];
      }
    }
  }

  return tree;
}

// biome-ignore lint/suspicious/noExplicitAny: Record can be a recursive record
function renderObject(value: Record<string, any>, indent = 0): string {
  const indentation = " ".repeat(indent);
  const entries = Object.keys(value).sort();
  const lines = ["{"];

  for (const key of entries) {
    const entry = value[key];
    const prefix = `${indentation}  ${key}: `;

    if (typeof entry === "string") {
      lines.push(`${prefix}${entry},`);
    } else {
      lines.push(`${prefix}${renderObject(entry, indent + 2)},`);
    }
  }

  lines.push(`${indentation}}`);
  return lines.join("\n");
}

async function main() {
  const files = await getFiles(__dirname);
  const tree = buildTree(files);
  const content = `const dynamics = ${renderObject(tree)} as const;\n\nexport default dynamics;\n`;

  await writeFile(outputFile, content, "utf8");
}

await main();