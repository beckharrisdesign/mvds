// Card component manifest. Structure + exceptions only; mechanical
// bindings follow figma/conventions.mjs. The `size` axis is drift-guarded
// against the TS prop union in src/components/ui/card.tsx (`size?: "default" |
// "sm"`) — Card is plain classes + data-attributes, not cva.
//
// Composite: the layer tree mirrors the code subcomponents (CardHeader/Title/
// Description/Content/Footer), and the Footer nests a Button INSTANCE to prove
// composition survives the mirror. No `state` axis (no disabled affordance).

export default {
  usage: [
    {
      component: "Card",
      rules: [
        {
          props: { disallow: ["onClick"] },
          reason: "A card is a plain container, so a click on it can't be reached by keyboard.",
          fix: "Put a Button or a link inside the card.",
        },
      ],
    },
    {
      component: "CardHeader",
      rules: [
        {
          inside: ["Card"],
          reason: "It's the top band of a card and takes its padding from it.",
          fix: "Wrap it in <Card>. For a heading outside a card, use a text-h3 or text-h4 heading.",
        },
      ],
    },
    {
      component: "CardTitle",
      rules: [
        {
          inside: ["Card"],
          reason: "It's the name of a card, not a heading style.",
          fix: 'Wrap it in <Card>. For a heading outside a card, use <h3 className="text-h4">.',
        },
      ],
    },
    {
      component: "CardDescription",
      rules: [
        {
          inside: ["Card"],
          reason: "It's the supporting line of a card, not a text style.",
          fix: 'Use <p className="text-small text-muted-foreground"> for small muted text.',
        },
      ],
    },
    {
      component: "CardAction",
      rules: [
        {
          inside: ["CardHeader"],
          reason: "The header's grid is what puts it in the top corner.",
          fix: "Move it into <CardHeader>, or use <CardFooter> for actions at the bottom.",
        },
      ],
    },
    {
      component: "CardContent",
      rules: [
        {
          inside: ["Card"],
          reason: "It's the body of a card and takes its padding from it.",
          fix: "Wrap it in <Card>, or use <Stack> if there's no card.",
        },
      ],
    },
    {
      component: "CardFooter",
      rules: [
        {
          inside: ["Card"],
          reason: "It's the bottom band of a card and takes its padding from it.",
          fix: "Wrap it in <Card>, or use <Inline> for a row of actions.",
        },
      ],
    },
  ],

  figma: {
    name: "Card",
    page: "Components",
    code: { file: "src/components/ui/card.tsx" },

    axes: [
      {
        name: "size",
        source: { kind: "prop-union", prop: "size" },
        options: ["default", "sm"],
      },
    ],
    defaults: { size: "default" },

    // Code is fluid-width; the Figma component gets a fixed canvas width with
    // horizontal-resize allowed on instances.
    base: {
      layout: { mode: "VERTICAL" },
      width: { value: 320, resizable: true },
      fill: { var: "card" },
      textFill: { var: "card-foreground" },
      stroke: { var: "foreground", opacity: 0.1 }, // ring-1 ring-foreground/10
      cornerRadius: { value: 14 }, // rounded-xl
      paddingY: { var: "space-16" }, // py-4 (pb-0 when footer present — Footer sits flush)
      paddingBottom: { value: 0 }, // has-data-[slot=card-footer]:pb-0
      gap: { var: "space-16" }, // gap-4
      children: [
        {
          name: "Header",
          layout: { mode: "VERTICAL" },
          paddingX: { var: "space-16" }, // px-4
          gap: { var: "space-4" }, // gap-1
          children: [
            { name: "Title", type: "TEXT", content: "Card title", textStyle: "Type/Heading 4" },
            {
              name: "Description",
              type: "TEXT",
              content: "Card description",
              textStyle: "Type/Small",
              textFill: { var: "muted-foreground" },
            },
          ],
        },
        {
          name: "Content",
          layout: { mode: "VERTICAL" },
          paddingX: { var: "space-16" }, // px-4
          children: [
            { name: "Body", type: "TEXT", content: "Card content", textStyle: "Type/Small" },
          ],
        },
        {
          name: "Footer",
          layout: { mode: "HORIZONTAL", counterAlign: "CENTER" },
          padding: { var: "space-16" }, // p-4
          fill: { var: "muted", opacity: 0.5 }, // bg-muted/50
          stroke: { var: "border", sides: ["TOP"] }, // border-t
          children: [
            // Nested instance — resolved via figma/figma.lock.json at sync time.
            {
              name: "Action",
              type: "INSTANCE",
              of: "Button",
              props: { variant: "default", size: "default", state: "default" },
            },
          ],
        },
      ],
    },

    perOption: {
      size: {
        default: {},
        // data-[size=sm]: gap-2 py-2; children px-2 / p-2 via group-data cascade.
        sm: {
          paddingY: { var: "space-8" },
          gap: { var: "space-8" },
          childOverrides: {
            Header: { paddingX: { var: "space-8" } },
            Content: { paddingX: { var: "space-8" } },
            Footer: { padding: { var: "space-8" } },
          },
        },
      },
    },
  },
}
