// Inline component manifest. Not mirrored in Figma: see `reason`.

export default {
  usage: [
    {
      component: "Inline",
      none: "It takes any content, and TypeScript already keeps its gap on the 8-grid.",
    },
  ],

  figma: {
    mirrored: false,
    reason: "pure arrangement — horizontal auto-layout with a gap, native in Figma",
    props: "align|className|gap|justify|wrap",
  },
}
