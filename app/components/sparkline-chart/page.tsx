import React from "react";
import { SparklineWorkbench } from "@/components/demos/sparkline-workbench";
import { getRegistryItems } from "@/lib/registry";

export default async function SparklineChartPage() {
  const registryItems = await getRegistryItems(["sparkline", "tokens"]);

  return <SparklineWorkbench registryItems={registryItems} />;
}
