import React from "react";
import { ToastWorkbench } from "@/components/demos/toast-workbench";
import { getRegistryItems } from "@/lib/registry";

export default async function ToastStackPage() {
  const registryItems = await getRegistryItems(["toast", "tokens"]);

  return <ToastWorkbench registryItems={registryItems} />;
}
