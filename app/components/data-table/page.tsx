import React from "react";
import { DataTableWorkbench } from "@/components/demos/data-table-workbench";
import { getRegistryItems } from "@/lib/registry";

export default async function DataTablePage() {
  const registryItems = await getRegistryItems(["data-table", "tokens"]);

  return <DataTableWorkbench registryItems={registryItems} />;
}
