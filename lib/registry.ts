import { readFile } from "node:fs/promises";
import path from "node:path";

export interface RegistryFile {
  path: string;
  target: string;
  type: string;
  content: string;
}

export interface RegistryItem {
  $schema?: string;
  name: string;
  type: string;
  title: string;
  description: string;
  dependencies: string[];
  files: RegistryFile[];
}

export interface RegistryCatalog {
  $schema?: string;
  name: string;
  homepage?: string;
  items: Array<Omit<RegistryItem, "files"> & { files: Array<Omit<RegistryFile, "content">> }>;
}

const REGISTRY_DIR = path.join(process.cwd(), "public", "r");

export async function getRegistryCatalog(): Promise<RegistryCatalog> {
  const filePath = path.join(REGISTRY_DIR, "registry.json");
  try {
    const raw = await readFile(filePath, "utf8");
    return JSON.parse(raw) as RegistryCatalog;
  } catch (error) {
    throw new Error(
      `Failed to load registry catalog from ${filePath}. Run "npm run registry:build" first. (${
        error instanceof Error ? error.message : String(error)
      })`
    );
  }
}

export async function getRegistryItem(name: string): Promise<RegistryItem> {
  const filePath = path.join(REGISTRY_DIR, `${name}.json`);
  try {
    const raw = await readFile(filePath, "utf8");
    return JSON.parse(raw) as RegistryItem;
  } catch (error) {
    throw new Error(
      `Failed to load registry item "${name}" from ${filePath}. Run "npm run registry:build" first. (${
        error instanceof Error ? error.message : String(error)
      })`
    );
  }
}

export async function getRegistryItems(names: string[]): Promise<RegistryItem[]> {
  return Promise.all(names.map((name) => getRegistryItem(name)));
}
