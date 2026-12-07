import React from "react";
import { DatePickerWorkbench } from "@/components/demos/date-picker-workbench";
import { getRegistryItems } from "@/lib/registry";

export default async function DatePickerPage() {
  const registryItems = await getRegistryItems([
    "date-picker",
    "calendar",
    "time-slot-picker",
    "date-time-suite",
    "tokens",
  ]);

  return <DatePickerWorkbench registryItems={registryItems} />;
}
