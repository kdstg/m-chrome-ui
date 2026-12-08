import React from "react";
import { ComboboxWorkbench } from "@/components/demos/combobox-workbench";
import { getRegistryItems } from "@/lib/registry";

export default async function ComboboxPage() {
  const registryItems = await getRegistryItems([
    "combobox",
    "select",
    "combobox-suite",
    "tokens",
  ]);

  return <ComboboxWorkbench registryItems={registryItems} />;
}
