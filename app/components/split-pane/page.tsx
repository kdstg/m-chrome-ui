import React from "react";
import { SplitPaneWorkbench } from "@/components/demos/split-pane-workbench";
import { getRegistryItems } from "@/lib/registry";

export default async function SplitPanePage() {
  const registryItems = await getRegistryItems(["split-pane", "tokens"]);

  return <SplitPaneWorkbench registryItems={registryItems} />;
}
