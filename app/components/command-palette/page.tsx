import React from "react";
import { CommandPaletteWorkbench } from "@/components/demos/command-palette-workbench";
import { getRegistryItems } from "@/lib/registry";

export default async function CommandPalettePage() {
  const registryItems = await getRegistryItems(["command-palette", "tokens"]);

  return <CommandPaletteWorkbench registryItems={registryItems} />;
}
