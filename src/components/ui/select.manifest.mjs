// Select component manifest.
// Axis: size (default / sm) — synthetic (data-[size=…] attribute).
// No disabled state per sync policy.
// Trigger: inline-flex border border-input rounded-lg text-small pl-2 pr-2.
// default: h-8 (32px), sm: h-6 (24px) rounded-[min(radius-md,10px)] = 8px.

export default {
  usage: [
    {
      component: "Select",
      rules: [
        {
          parts: ["SelectTrigger", "SelectContent"],
          reason: "It draws nothing itself: the trigger opens it and the content lists the choices.",
          fix: "Add <SelectTrigger> with a <SelectValue>, and <SelectContent> with the items.",
        },
      ],
    },
    {
      component: "SelectTrigger",
      rules: [
        {
          inside: ["Select"],
          reason: "It opens the select around it, and crashes without one.",
          fix: "Wrap it in <Select>. For a button that opens something else, use <Button>.",
        },
      ],
    },
    {
      component: "SelectContent",
      rules: [
        {
          inside: ["Select"],
          reason: "It's the list that the select opens, and crashes without one.",
          fix: "Wrap it in <Select>.",
        },
      ],
    },
    {
      component: "SelectValue",
      rules: [
        {
          inside: ["SelectTrigger"],
          reason: "It shows the current choice on the closed control.",
          fix: "Move it into <SelectTrigger>.",
        },
      ],
    },
    {
      component: "SelectItem",
      rules: [
        {
          inside: ["SelectContent"],
          reason: "It's one choice in the open list.",
          fix: "Move it into <SelectContent>.",
        },
      ],
    },
    {
      component: "SelectGroup",
      rules: [
        {
          inside: ["SelectContent"],
          reason: "It groups choices in the open list.",
          fix: "Move it into <SelectContent>.",
        },
      ],
    },
    {
      component: "SelectLabel",
      rules: [
        {
          inside: ["SelectGroup"],
          reason: "It names the group around it for screen readers, and crashes without one.",
          fix: "Wrap it and its items in <SelectGroup>. To label the whole select, use <Label>.",
        },
      ],
    },
    {
      component: "SelectSeparator",
      rules: [
        {
          inside: ["SelectContent"],
          reason: "It divides choices in the open list.",
          fix: "Move it into <SelectContent>.",
        },
      ],
    },
  ],

  figma: {
    name: "Select",
    page: "Components",
    code: { file: "src/components/ui/select.tsx" },

    axes: [
      {
        name: "size",
        source: { kind: "synthetic" },
        options: ["default", "sm"],
      },
    ],
    defaults: { size: "default" },

    base: {
      layout: { mode: "HORIZONTAL", primaryAlign: "CENTER", counterAlign: "SPACE_BETWEEN" },
      width: { value: 160, resizable: true },
      cornerRadius: { var: "radius" }, // rounded-lg
      stroke: { var: "input" }, // border-input (--input, not --border)
      paddingX: { var: "space-8" }, // pl-2 pr-2
      gap: { var: "space-8" }, // gap-2
      children: [
        {
          name: "Value",
          type: "TEXT",
          content: "Select option",
          textStyle: "Type/Small",
          textFill: { var: "foreground" },
        },
        {
          name: "Icon",
          type: "TEXT",
          content: "⌄",
          textStyle: "Type/Small",
          textFill: { var: "muted-foreground" },
        },
      ],
    },

    perOption: {
      size: {
        default: {
          height: { var: "space-32" }, // h-8
          cornerRadius: { var: "radius" },
        },
        sm: {
          height: { var: "space-24" }, // h-6
          cornerRadius: { value: 8 }, // rounded-[min(radius-md,10px)]
        },
      },
    },
  },
}
