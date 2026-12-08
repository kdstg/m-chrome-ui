/**
 * Declarative Open-Code Component Registry Manifest
 * Add future Phase 1, 2, and 3 components here and run `npm run registry:build`.
 */

export const registryConfig = [
  {
    name: "tokens",
    type: "registry:style",
    title: "M-Chrome UI Tokens",
    description:
      "M-Chrome UI Obsidian Dark & Alabaster Light CSS token architecture, .ui-bento-surface materiality, and density scales.",
    dependencies: [],
    files: [
      {
        path: "styles/tokens.css",
        target: "styles/tokens.css",
        type: "registry:file",
      },
      {
        path: "lib/contrast.ts",
        target: "lib/contrast.ts",
        type: "registry:lib",
      },
    ],
  },
  {
    name: "slider",
    type: "registry:ui",
    title: "Slider",
    description:
      "Headless-grade linear, dual-thumb range, stepped/ticked, vertical, and synced-input slider primitive.",
    dependencies: ["motion", "clsx", "tailwind-merge"],
    files: [
      {
        path: "components/ui/slider.tsx",
        target: "components/ui/slider.tsx",
        type: "registry:ui",
      },
      {
        path: "lib/cn.ts",
        target: "lib/cn.ts",
        type: "registry:lib",
      },
      {
        path: "lib/motion.ts",
        target: "lib/motion.ts",
        type: "registry:lib",
      },
      {
        path: "lib/math.ts",
        target: "lib/math.ts",
        type: "registry:lib",
      },
      {
        path: "hooks/use-controllable-state.ts",
        target: "hooks/use-controllable-state.ts",
        type: "registry:hook",
      },
      {
        path: "hooks/use-merged-refs.ts",
        target: "hooks/use-merged-refs.ts",
        type: "registry:hook",
      },
    ],
  },
  {
    name: "radial-slider",
    type: "registry:ui",
    title: "Radial Slider",
    description:
      "Concentric rotary dial slider with atan2 polar tracking, milled perimeter ticks, and bottom-gap deadzone hysteresis.",
    dependencies: ["motion", "clsx", "tailwind-merge"],
    files: [
      {
        path: "components/ui/radial-slider.tsx",
        target: "components/ui/radial-slider.tsx",
        type: "registry:ui",
      },
      {
        path: "lib/cn.ts",
        target: "lib/cn.ts",
        type: "registry:lib",
      },
      {
        path: "lib/motion.ts",
        target: "lib/motion.ts",
        type: "registry:lib",
      },
      {
        path: "lib/math.ts",
        target: "lib/math.ts",
        type: "registry:lib",
      },
      {
        path: "hooks/use-controllable-state.ts",
        target: "hooks/use-controllable-state.ts",
        type: "registry:hook",
      },
      {
        path: "hooks/use-merged-refs.ts",
        target: "hooks/use-merged-refs.ts",
        type: "registry:hook",
      },
    ],
  },
  {
    name: "slider-suite",
    type: "registry:ui",
    title: "Slider Suite (Full)",
    description:
      "Complete Slider + RadialSlider primitives with shared precision math, motion curves, and controllable-state hooks.",
    dependencies: ["motion", "clsx", "tailwind-merge"],
    files: [
      {
        path: "components/ui/slider.tsx",
        target: "components/ui/slider.tsx",
        type: "registry:ui",
      },
      {
        path: "components/ui/radial-slider.tsx",
        target: "components/ui/radial-slider.tsx",
        type: "registry:ui",
      },
      {
        path: "lib/cn.ts",
        target: "lib/cn.ts",
        type: "registry:lib",
      },
      {
        path: "lib/motion.ts",
        target: "lib/motion.ts",
        type: "registry:lib",
      },
      {
        path: "lib/math.ts",
        target: "lib/math.ts",
        type: "registry:lib",
      },
      {
        path: "hooks/use-controllable-state.ts",
        target: "hooks/use-controllable-state.ts",
        type: "registry:hook",
      },
      {
        path: "hooks/use-merged-refs.ts",
        target: "hooks/use-merged-refs.ts",
        type: "registry:hook",
      },
      {
        path: "styles/tokens.css",
        target: "styles/tokens.css",
        type: "registry:file",
      },
    ],
  },
  {
    name: "calendar",
    type: "registry:ui",
    title: "Calendar",
    description:
      "Zero-dependency single & range calendar with dual-month layout, month/year quick-jump, presets, and roving keyboard navigation.",
    dependencies: ["motion", "clsx", "tailwind-merge", "lucide-react"],
    files: [
      {
        path: "components/ui/calendar.tsx",
        target: "components/ui/calendar.tsx",
        type: "registry:ui",
      },
      {
        path: "lib/date.ts",
        target: "lib/date.ts",
        type: "registry:lib",
      },
      {
        path: "lib/cn.ts",
        target: "lib/cn.ts",
        type: "registry:lib",
      },
      {
        path: "lib/motion.ts",
        target: "lib/motion.ts",
        type: "registry:lib",
      },
      {
        path: "hooks/use-controllable-state.ts",
        target: "hooks/use-controllable-state.ts",
        type: "registry:hook",
      },
      {
        path: "hooks/use-merged-refs.ts",
        target: "hooks/use-merged-refs.ts",
        type: "registry:hook",
      },
    ],
  },
  {
    name: "date-picker",
    type: "registry:ui",
    title: "Date Picker",
    description:
      "Floating portal Date & Date-Range Picker with viewport collision flipping, recessed trigger, presets, and focus restoration.",
    dependencies: ["motion", "clsx", "tailwind-merge", "lucide-react"],
    files: [
      {
        path: "components/ui/date-picker.tsx",
        target: "components/ui/date-picker.tsx",
        type: "registry:ui",
      },
      {
        path: "components/ui/calendar.tsx",
        target: "components/ui/calendar.tsx",
        type: "registry:ui",
      },
      {
        path: "lib/date.ts",
        target: "lib/date.ts",
        type: "registry:lib",
      },
      {
        path: "lib/cn.ts",
        target: "lib/cn.ts",
        type: "registry:lib",
      },
      {
        path: "lib/motion.ts",
        target: "lib/motion.ts",
        type: "registry:lib",
      },
      {
        path: "hooks/use-controllable-state.ts",
        target: "hooks/use-controllable-state.ts",
        type: "registry:hook",
      },
      {
        path: "hooks/use-merged-refs.ts",
        target: "hooks/use-merged-refs.ts",
        type: "registry:hook",
      },
      {
        path: "hooks/use-floating-position.ts",
        target: "hooks/use-floating-position.ts",
        type: "registry:hook",
      },
    ],
  },
  {
    name: "time-slot-picker",
    type: "registry:ui",
    title: "Time Slot Picker",
    description:
      "Scheduling-grade 15/30/60m time-slot grid with 12h/24h toggle, booked slots, grouped periods, and roving radiogroup keys.",
    dependencies: ["motion", "clsx", "tailwind-merge", "lucide-react"],
    files: [
      {
        path: "components/ui/time-slot-picker.tsx",
        target: "components/ui/time-slot-picker.tsx",
        type: "registry:ui",
      },
      {
        path: "lib/date.ts",
        target: "lib/date.ts",
        type: "registry:lib",
      },
      {
        path: "lib/cn.ts",
        target: "lib/cn.ts",
        type: "registry:lib",
      },
      {
        path: "lib/motion.ts",
        target: "lib/motion.ts",
        type: "registry:lib",
      },
      {
        path: "hooks/use-controllable-state.ts",
        target: "hooks/use-controllable-state.ts",
        type: "registry:hook",
      },
    ],
  },
  {
    name: "date-time-suite",
    type: "registry:ui",
    title: "Date & Time Suite (Full)",
    description:
      "Complete Calendar, DatePicker, and TimeSlotPicker primitives with DST-safe calendar math, portal positioning, and tokens.",
    dependencies: ["motion", "clsx", "tailwind-merge", "lucide-react"],
    files: [
      {
        path: "components/ui/calendar.tsx",
        target: "components/ui/calendar.tsx",
        type: "registry:ui",
      },
      {
        path: "components/ui/date-picker.tsx",
        target: "components/ui/date-picker.tsx",
        type: "registry:ui",
      },
      {
        path: "components/ui/time-slot-picker.tsx",
        target: "components/ui/time-slot-picker.tsx",
        type: "registry:ui",
      },
      {
        path: "lib/date.ts",
        target: "lib/date.ts",
        type: "registry:lib",
      },
      {
        path: "lib/cn.ts",
        target: "lib/cn.ts",
        type: "registry:lib",
      },
      {
        path: "lib/motion.ts",
        target: "lib/motion.ts",
        type: "registry:lib",
      },
      {
        path: "hooks/use-controllable-state.ts",
        target: "hooks/use-controllable-state.ts",
        type: "registry:hook",
      },
      {
        path: "hooks/use-merged-refs.ts",
        target: "hooks/use-merged-refs.ts",
        type: "registry:hook",
      },
      {
        path: "hooks/use-floating-position.ts",
        target: "hooks/use-floating-position.ts",
        type: "registry:hook",
      },
      {
        path: "styles/tokens.css",
        target: "styles/tokens.css",
        type: "registry:file",
      },
    ],
  },
  {
    name: "select",
    type: "registry:ui",
    title: "Select",
    description:
      "Accessible listbox Select primitive with 500ms typeahead buffering, grouped metadata, stationary-cursor protection, and portal positioning.",
    dependencies: ["motion", "clsx", "tailwind-merge", "lucide-react"],
    files: [
      {
        path: "components/ui/select.tsx",
        target: "components/ui/select.tsx",
        type: "registry:ui",
      },
      {
        path: "lib/cn.ts",
        target: "lib/cn.ts",
        type: "registry:lib",
      },
      {
        path: "lib/motion.ts",
        target: "lib/motion.ts",
        type: "registry:lib",
      },
      {
        path: "hooks/use-controllable-state.ts",
        target: "hooks/use-controllable-state.ts",
        type: "registry:hook",
      },
      {
        path: "hooks/use-merged-refs.ts",
        target: "hooks/use-merged-refs.ts",
        type: "registry:hook",
      },
      {
        path: "hooks/use-floating-position.ts",
        target: "hooks/use-floating-position.ts",
        type: "registry:hook",
      },
    ],
  },
  {
    name: "combobox",
    type: "registry:ui",
    title: "Combobox",
    description:
      "WAI-ARIA 1.2 single & multi-select Combobox with subsequence fuzzy ranking, character highlighting, creatable tags, and async loading.",
    dependencies: ["motion", "clsx", "tailwind-merge", "lucide-react"],
    files: [
      {
        path: "components/ui/combobox.tsx",
        target: "components/ui/combobox.tsx",
        type: "registry:ui",
      },
      {
        path: "lib/fuzzy.ts",
        target: "lib/fuzzy.ts",
        type: "registry:lib",
      },
      {
        path: "lib/cn.ts",
        target: "lib/cn.ts",
        type: "registry:lib",
      },
      {
        path: "lib/motion.ts",
        target: "lib/motion.ts",
        type: "registry:lib",
      },
      {
        path: "hooks/use-controllable-state.ts",
        target: "hooks/use-controllable-state.ts",
        type: "registry:hook",
      },
      {
        path: "hooks/use-merged-refs.ts",
        target: "hooks/use-merged-refs.ts",
        type: "registry:hook",
      },
      {
        path: "hooks/use-floating-position.ts",
        target: "hooks/use-floating-position.ts",
        type: "registry:hook",
      },
    ],
  },
  {
    name: "combobox-suite",
    type: "registry:ui",
    title: "Combobox & Select Suite",
    description:
      "Complete Select and Combobox primitives with zero-dependency fuzzy matching, floating portal positioning, and M-Chrome UI tokens.",
    dependencies: ["motion", "clsx", "tailwind-merge", "lucide-react"],
    files: [
      {
        path: "components/ui/select.tsx",
        target: "components/ui/select.tsx",
        type: "registry:ui",
      },
      {
        path: "components/ui/combobox.tsx",
        target: "components/ui/combobox.tsx",
        type: "registry:ui",
      },
      {
        path: "lib/fuzzy.ts",
        target: "lib/fuzzy.ts",
        type: "registry:lib",
      },
      {
        path: "lib/cn.ts",
        target: "lib/cn.ts",
        type: "registry:lib",
      },
      {
        path: "lib/motion.ts",
        target: "lib/motion.ts",
        type: "registry:lib",
      },
      {
        path: "hooks/use-controllable-state.ts",
        target: "hooks/use-controllable-state.ts",
        type: "registry:hook",
      },
      {
        path: "hooks/use-merged-refs.ts",
        target: "hooks/use-merged-refs.ts",
        type: "registry:hook",
      },
      {
        path: "hooks/use-floating-position.ts",
        target: "hooks/use-floating-position.ts",
        type: "registry:hook",
      },
      {
        path: "styles/tokens.css",
        target: "styles/tokens.css",
        type: "registry:file",
      },
    ],
  },
  {
    name: "number-stepper",
    type: "registry:ui",
    title: "Number Stepper",
    description:
      "WAI-ARIA spinbutton with exact decimal arithmetic, hold-to-accelerate physics, horizontal label scrubbing, and boundary detent feedback.",
    dependencies: ["motion", "clsx", "tailwind-merge", "lucide-react"],
    files: [
      {
        path: "components/ui/number-stepper.tsx",
        target: "components/ui/number-stepper.tsx",
        type: "registry:ui",
      },
      {
        path: "lib/number.ts",
        target: "lib/number.ts",
        type: "registry:lib",
      },
      {
        path: "lib/cn.ts",
        target: "lib/cn.ts",
        type: "registry:lib",
      },
      {
        path: "lib/motion.ts",
        target: "lib/motion.ts",
        type: "registry:lib",
      },
      {
        path: "hooks/use-controllable-state.ts",
        target: "hooks/use-controllable-state.ts",
        type: "registry:hook",
      },
      {
        path: "hooks/use-merged-refs.ts",
        target: "hooks/use-merged-refs.ts",
        type: "registry:hook",
      },
    ],
  },
  {
    name: "command-palette",
    type: "registry:ui",
    title: "Command Palette",
    description:
      "WAI-ARIA command palette dialog & inline listbox with subsequence fuzzy ranking, nested sub-page stacks, global ⌘K shortcut, and zero-shift scroll lock.",
    dependencies: ["motion", "clsx", "tailwind-merge", "lucide-react"],
    files: [
      {
        path: "components/ui/command-palette.tsx",
        target: "components/ui/command-palette.tsx",
        type: "registry:ui",
      },
      {
        path: "hooks/use-focus-trap.ts",
        target: "hooks/use-focus-trap.ts",
        type: "registry:hook",
      },
      {
        path: "lib/fuzzy.ts",
        target: "lib/fuzzy.ts",
        type: "registry:lib",
      },
      {
        path: "lib/cn.ts",
        target: "lib/cn.ts",
        type: "registry:lib",
      },
      {
        path: "lib/motion.ts",
        target: "lib/motion.ts",
        type: "registry:lib",
      },
      {
        path: "hooks/use-controllable-state.ts",
        target: "hooks/use-controllable-state.ts",
        type: "registry:hook",
      },
      {
        path: "hooks/use-merged-refs.ts",
        target: "hooks/use-merged-refs.ts",
        type: "registry:hook",
      },
    ],
  },
];
