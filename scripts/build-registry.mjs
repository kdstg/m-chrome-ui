import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { registryConfig } from "../registry/registry.config.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

const usesSrcPrefix = existsSync(path.join(rootDir, "src", "components"));
const outputDir = path.join(rootDir, "public", "r");

mkdirSync(outputDir, { recursive: true });

function resolveSourcePath(relativePath) {
  const candidates = usesSrcPrefix
    ? [path.join(rootDir, "src", relativePath), path.join(rootDir, relativePath)]
    : [path.join(rootDir, relativePath)];

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }

  throw new Error(
    `[registry:build] Missing source file "${relativePath}". Checked: ${candidates.join(", ")}`
  );
}

const catalogItems = [];
const summaryRows = [];

for (const item of registryConfig) {
  const resolvedFiles = item.files.map((fileEntry) => {
    const absPath = resolveSourcePath(fileEntry.path);
    const content = readFileSync(absPath, "utf8");
    return {
      path: fileEntry.path,
      target: fileEntry.target,
      type: fileEntry.type,
      content,
    };
  });

  const itemPayload = {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: item.name,
    type: item.type,
    title: item.title,
    description: item.description,
    dependencies: item.dependencies,
    files: resolvedFiles,
  };

  const outFile = path.join(outputDir, `${item.name}.json`);
  const serialized = JSON.stringify(itemPayload, null, 2) + "\n";
  writeFileSync(outFile, serialized, "utf8");

  catalogItems.push({
    name: item.name,
    type: item.type,
    title: item.title,
    description: item.description,
    dependencies: item.dependencies,
    files: item.files.map((f) => ({
      path: f.path,
      target: f.target,
      type: f.type,
    })),
  });

  summaryRows.push({
    manifest: `public/r/${item.name}.json`,
    files: resolvedFiles.length,
    bytes: Buffer.byteLength(serialized, "utf8"),
  });
}

const registryIndexPayload = {
  $schema: "https://ui.shadcn.com/schema/registry.json",
  name: "m-chrome-ui",
  homepage: "/",
  items: catalogItems,
};

const indexFile = path.join(outputDir, "registry.json");
const indexSerialized = JSON.stringify(registryIndexPayload, null, 2) + "\n";
writeFileSync(indexFile, indexSerialized, "utf8");

summaryRows.push({
  manifest: "public/r/registry.json",
  files: catalogItems.length,
  bytes: Buffer.byteLength(indexSerialized, "utf8"),
});

console.log("[registry:build] Generated Open-Code Registry manifests:");
for (const row of summaryRows) {
  const kb = (row.bytes / 1024).toFixed(2);
  console.log(
    `  • ${row.manifest.padEnd(28)} ${String(row.files).padStart(2)} entries  ${kb.padStart(7)} KB`
  );
}
