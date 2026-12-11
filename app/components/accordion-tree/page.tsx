import React from "react";
import { AccordionTreeWorkbench } from "@/components/demos/accordion-tree-workbench";
import { getRegistryItems } from "@/lib/registry";

export default async function AccordionTreePage() {
  const registryItems = await getRegistryItems([
    "accordion",
    "tree-view",
    "disclosure-suite",
    "tokens",
  ]);

  return <AccordionTreeWorkbench registryItems={registryItems} />;
}
