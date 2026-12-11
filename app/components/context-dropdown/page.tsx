import React from "react";
import { MenuWorkbench } from "@/components/demos/menu-workbench";
import { getRegistryItems } from "@/lib/registry";

export default async function ContextDropdownPage() {
  const registryItems = await getRegistryItems([
    "dropdown-menu",
    "context-menu",
    "menu-suite",
    "tokens",
  ]);

  return <MenuWorkbench registryItems={registryItems} />;
}
