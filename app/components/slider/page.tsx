import React from "react";
import { SliderWorkbench } from "@/components/demos/slider-workbench";
import { getRegistryItems } from "@/lib/registry";

export default async function SliderPage() {
  const registryItems = await getRegistryItems([
    "slider",
    "radial-slider",
    "slider-suite",
    "tokens",
  ]);

  return <SliderWorkbench registryItems={registryItems} />;
}
