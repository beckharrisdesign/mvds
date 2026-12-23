// Spacer component manifest. Not mirrored in Figma: see `reason`.

export default {
  usage: [
    {
      component: "Spacer",
      none: "It works in any layout, and TypeScript already keeps its size on the 8-grid.",
    },
  ],

  figma: {
    mirrored: false,
    reason: "pure arrangement — fixed or flexible space, expressed as auto-layout gap in Figma",
    props: "axis|className|size",
  },
}
