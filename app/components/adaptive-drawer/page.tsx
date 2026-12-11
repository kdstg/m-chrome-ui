import React from "react";
import { DrawerWorkbench } from "@/components/demos/drawer-workbench";
import { getRegistryItems } from "@/lib/registry";

export default async function AdaptiveDrawerPage() {
  const registryItems = await getRegistryItems(["drawer", "tokens"]);

  return <DrawerWorkbench registryItems={registryItems} />;
}
