// GridItem component manifest. Not mirrored in Figma: see `reason`.

// The numbers src/index.css generates grid classes for. A test compares the two.
const COLUMNS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]

export default {
  usage: [
    {
      component: "GridItem",
      rules: [
        {
          inside: ["Grid"],
          reason: "Spans are measured in the columns of the grid around it.",
          fix: "Wrap it in <Grid>, or use <Stack> or <Inline> if there are no columns.",
        },
        {
          props: { allow: { span: COLUMNS, start: COLUMNS } },
          reason: "Classes exist only for 1 to 12 columns, so any other number does nothing.",
          fix: "Use 1 to 12.",
        },
      ],
    },
    {
      component: "Col",
      rules: [
        {
          inside: ["Grid"],
          reason: "Spans are measured in the columns of the grid around it.",
          fix: "Wrap it in <Grid>, or use <Stack> or <Inline> if there are no columns.",
        },
        {
          props: { allow: { span: COLUMNS, start: COLUMNS } },
          reason: "Classes exist only for 1 to 12 columns, so any other number does nothing.",
          fix: "Use 1 to 12.",
        },
      ],
    },
  ],

  figma: {
    mirrored: false,
    reason: "pure arrangement — a span within a native grid, nothing to render standalone",
    props: "className|span|start",
  },
}
