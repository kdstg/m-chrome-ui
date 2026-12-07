import React from "react";
import { OverviewWorkbench } from "@/components/demos/overview-workbench";
import { getRegistryCatalog } from "@/lib/registry";

export default async function HomePage() {
  const catalog = await getRegistryCatalog();
  return <OverviewWorkbench catalog={catalog} />;
}
