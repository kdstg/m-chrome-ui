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
  {
    name: "dropdown-menu",
    type: "registry:ui",
    title: "Dropdown Menu",
    description:
      "Portal floating menu with safe-triangle diagonal sub-menus, checkboxes, radios, typeahead lookup, and smoked-glass materiality.",
    dependencies: ["motion", "clsx", "tailwind-merge", "lucide-react"],
    files: [
      { path: "components/ui/dropdown-menu.tsx", target: "components/ui/dropdown-menu.tsx", type: "registry:ui" },
      { path: "lib/geometry.ts", target: "lib/geometry.ts", type: "registry:lib" },
      { path: "lib/cn.ts", target: "lib/cn.ts", type: "registry:lib" },
      { path: "lib/motion.ts", target: "lib/motion.ts", type: "registry:lib" },
      { path: "hooks/use-floating-position.ts", target: "hooks/use-floating-position.ts", type: "registry:hook" },
      { path: "hooks/use-controllable-state.ts", target: "hooks/use-controllable-state.ts", type: "registry:hook" },
      { path: "hooks/use-merged-refs.ts", target: "hooks/use-merged-refs.ts", type: "registry:hook" },
    ],
  },
  {
    name: "context-menu",
    type: "registry:ui",
    title: "Context Menu",
    description:
      "Right-click virtual pointer menu with viewport edge flipping, touch long-press, and nested safe-triangle sub-menus.",
    dependencies: ["motion", "clsx", "tailwind-merge", "lucide-react"],
    files: [
      { path: "components/ui/context-menu.tsx", target: "components/ui/context-menu.tsx", type: "registry:ui" },
      { path: "components/ui/dropdown-menu.tsx", target: "components/ui/dropdown-menu.tsx", type: "registry:ui" },
      { path: "lib/geometry.ts", target: "lib/geometry.ts", type: "registry:lib" },
      { path: "lib/cn.ts", target: "lib/cn.ts", type: "registry:lib" },
      { path: "lib/motion.ts", target: "lib/motion.ts", type: "registry:lib" },
      { path: "hooks/use-floating-position.ts", target: "hooks/use-floating-position.ts", type: "registry:hook" },
      { path: "hooks/use-controllable-state.ts", target: "hooks/use-controllable-state.ts", type: "registry:hook" },
      { path: "hooks/use-merged-refs.ts", target: "hooks/use-merged-refs.ts", type: "registry:hook" },
    ],
  },
  {
    name: "menu-suite",
    type: "registry:ui",
    title: "Menu Suite (Context & Dropdown)",
    description:
      "Unified DropdownMenu and ContextMenu primitives sharing a safe-triangle sub-menu engine, typeahead, and smoked-glass overlay surfaces.",
    dependencies: ["motion", "clsx", "tailwind-merge", "lucide-react"],
    files: [
      { path: "components/ui/dropdown-menu.tsx", target: "components/ui/dropdown-menu.tsx", type: "registry:ui" },
      { path: "components/ui/context-menu.tsx", target: "components/ui/context-menu.tsx", type: "registry:ui" },
      { path: "lib/geometry.ts", target: "lib/geometry.ts", type: "registry:lib" },
      { path: "lib/cn.ts", target: "lib/cn.ts", type: "registry:lib" },
      { path: "lib/motion.ts", target: "lib/motion.ts", type: "registry:lib" },
      { path: "hooks/use-floating-position.ts", target: "hooks/use-floating-position.ts", type: "registry:hook" },
      { path: "hooks/use-controllable-state.ts", target: "hooks/use-controllable-state.ts", type: "registry:hook" },
      { path: "hooks/use-merged-refs.ts", target: "hooks/use-merged-refs.ts", type: "registry:hook" },
    ],
  },
  {
    name: "drawer",
    type: "registry:ui",
    title: "Adaptive Drawer",
    description:
      "Adaptive desktop panel / mobile swipeable bottom sheet with multi-detent snap points, velocity dismissal, and nested depth scaling.",
    dependencies: ["motion", "clsx", "tailwind-merge", "lucide-react"],
    files: [
      { path: "components/ui/drawer.tsx", target: "components/ui/drawer.tsx", type: "registry:ui" },
      { path: "hooks/use-focus-trap.ts", target: "hooks/use-focus-trap.ts", type: "registry:hook" },
      { path: "hooks/use-controllable-state.ts", target: "hooks/use-controllable-state.ts", type: "registry:hook" },
      { path: "hooks/use-merged-refs.ts", target: "hooks/use-merged-refs.ts", type: "registry:hook" },
      { path: "lib/cn.ts", target: "lib/cn.ts", type: "registry:lib" },
      { path: "lib/motion.ts", target: "lib/motion.ts", type: "registry:lib" },
    ],
  },
  {
    name: "accordion",
    type: "registry:ui",
    title: "Accordion",
    description:
      "Accessible single or multi-expand disclosure panels with GPU height interpolation and roving trigger keyboard control.",
    dependencies: ["motion", "clsx", "tailwind-merge", "lucide-react"],
    files: [
      { path: "components/ui/accordion.tsx", target: "components/ui/accordion.tsx", type: "registry:ui" },
      { path: "hooks/use-controllable-state.ts", target: "hooks/use-controllable-state.ts", type: "registry:hook" },
      { path: "hooks/use-merged-refs.ts", target: "hooks/use-merged-refs.ts", type: "registry:hook" },
      { path: "lib/cn.ts", target: "lib/cn.ts", type: "registry:lib" },
      { path: "lib/motion.ts", target: "lib/motion.ts", type: "registry:lib" },
    ],
  },
  {
    name: "tree-view",
    type: "registry:ui",
    title: "Tree View",
    description:
      "WAI-ARIA 1.2 hierarchical explorer with architectural indent guides, full arrow/asterisk keyboard traversal, and async lazy loading.",
    dependencies: ["clsx", "tailwind-merge", "lucide-react"],
    files: [
      { path: "components/ui/tree-view.tsx", target: "components/ui/tree-view.tsx", type: "registry:ui" },
      { path: "hooks/use-controllable-state.ts", target: "hooks/use-controllable-state.ts", type: "registry:hook" },
      { path: "hooks/use-merged-refs.ts", target: "hooks/use-merged-refs.ts", type: "registry:hook" },
      { path: "lib/cn.ts", target: "lib/cn.ts", type: "registry:lib" },
    ],
  },
  {
    name: "disclosure-suite",
    type: "registry:ui",
    title: "Disclosure Suite (Accordion & Tree)",
    description:
      "Complete Accordion and WAI-ARIA TreeView primitives with GPU height reveals, indent guides, and async lazy child loading.",
    dependencies: ["motion", "clsx", "tailwind-merge", "lucide-react"],
    files: [
      { path: "components/ui/accordion.tsx", target: "components/ui/accordion.tsx", type: "registry:ui" },
      { path: "components/ui/tree-view.tsx", target: "components/ui/tree-view.tsx", type: "registry:ui" },
      { path: "hooks/use-controllable-state.ts", target: "hooks/use-controllable-state.ts", type: "registry:hook" },
      { path: "hooks/use-merged-refs.ts", target: "hooks/use-merged-refs.ts", type: "registry:hook" },
      { path: "lib/cn.ts", target: "lib/cn.ts", type: "registry:lib" },
      { path: "lib/motion.ts", target: "lib/motion.ts", type: "registry:lib" },
    ],
  },
  {
    name: "data-table",
    type: "registry:ui",
    title: "Data Table",
    description:
      "Generic TypeScript table engine with multi-column Shift+Click sorting, fuzzy filtering, Shift-range selection, expandable rows, and CSV export.",
    dependencies: ["motion", "clsx", "tailwind-merge", "lucide-react"],
    files: [
      { path: "components/ui/data-table.tsx", target: "components/ui/data-table.tsx", type: "registry:ui" },
      { path: "components/ui/dropdown-menu.tsx", target: "components/ui/dropdown-menu.tsx", type: "registry:ui" },
      { path: "lib/fuzzy.ts", target: "lib/fuzzy.ts", type: "registry:lib" },
      { path: "lib/geometry.ts", target: "lib/geometry.ts", type: "registry:lib" },
      { path: "lib/cn.ts", target: "lib/cn.ts", type: "registry:lib" },
      { path: "lib/motion.ts", target: "lib/motion.ts", type: "registry:lib" },
      { path: "hooks/use-floating-position.ts", target: "hooks/use-floating-position.ts", type: "registry:hook" },
      { path: "hooks/use-controllable-state.ts", target: "hooks/use-controllable-state.ts", type: "registry:hook" },
      { path: "hooks/use-merged-refs.ts", target: "hooks/use-merged-refs.ts", type: "registry:hook" },
    ],
  },
  {
    name: "toast",
    type: "registry:ui",
    title: "Toast Stack",
    description:
      "Zero-provider useSyncExternalStore notification deck with 3D stacked layers, hover fan-out timer pause, swipe dismissal, and promise morphing.",
    dependencies: ["motion", "clsx", "tailwind-merge", "lucide-react"],
    files: [
      { path: "components/ui/toast.tsx", target: "components/ui/toast.tsx", type: "registry:ui" },
      { path: "lib/toast-store.ts", target: "lib/toast-store.ts", type: "registry:lib" },
      { path: "lib/cn.ts", target: "lib/cn.ts", type: "registry:lib" },
      { path: "lib/motion.ts", target: "lib/motion.ts", type: "registry:lib" },
    ],
  },
  {
    name: "sparkline",
    type: "registry:ui",
    title: "Sparkline Chart",
    description:
      "Responsive zero-overshoot monotone cubic Hermite SVG sparklines (line, area, bar) with ResizeObserver scaling and scrub crosshair tooltips.",
    dependencies: ["motion", "clsx", "tailwind-merge"],
    files: [
      { path: "components/ui/sparkline.tsx", target: "components/ui/sparkline.tsx", type: "registry:ui" },
      { path: "lib/svg-path.ts", target: "lib/svg-path.ts", type: "registry:lib" },
      { path: "lib/cn.ts", target: "lib/cn.ts", type: "registry:lib" },
      { path: "lib/motion.ts", target: "lib/motion.ts", type: "registry:lib" },
    ],
  },
  {
    name: "split-pane",
    type: "registry:ui",
    title: "Split Pane",
    description:
      "Nested horizontal/vertical multi-panel layout engine with pointer drag tracking, snap-to-collapse, double-click reset, and persistence.",
    dependencies: ["clsx", "tailwind-merge"],
    files: [
      { path: "components/ui/split-pane.tsx", target: "components/ui/split-pane.tsx", type: "registry:ui" },
      { path: "hooks/use-controllable-state.ts", target: "hooks/use-controllable-state.ts", type: "registry:hook" },
      { path: "hooks/use-merged-refs.ts", target: "hooks/use-merged-refs.ts", type: "registry:hook" },
      { path: "lib/cn.ts", target: "lib/cn.ts", type: "registry:lib" },
    ],
  },
];
