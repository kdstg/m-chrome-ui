import React from "react";
import { NumberStepperWorkbench } from "@/components/demos/number-stepper-workbench";
import { getRegistryItems } from "@/lib/registry";

export default async function NumberStepperPage() {
  const registryItems = await getRegistryItems(["number-stepper", "tokens"]);

  return <NumberStepperWorkbench registryItems={registryItems} />;
}
