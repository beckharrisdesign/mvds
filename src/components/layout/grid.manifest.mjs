// Grid component manifest. Not mirrored in Figma: see `reason`.

// The numbers src/index.css generates grid classes for. A test compares the two.
const COLUMNS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]

export default {
  usage: [
    {
      component: "Grid",
      rules: [
        {
          props: { allow: { cols: COLUMNS } },
          reason: "Classes exist only for 1 to 12 columns, so any other number does nothing.",
          fix: "Use 1 to 12 columns.",
        },
      ],
    },
  ],

  figma: {
    mirrored: false,
    reason: "pure arrangement — the column field is native auto-layout in Figma",
    props: "className|cols|gap",
  },
}
