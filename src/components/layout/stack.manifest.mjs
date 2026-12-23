// Stack component manifest. Not mirrored in Figma: see `reason`.

export default {
  usage: [
    {
      component: "Stack",
      none: "It takes any content, and TypeScript already keeps its gap on the 8-grid.",
    },
  ],

  figma: {
    mirrored: false,
    reason: "pure arrangement — vertical auto-layout with a gap, native in Figma",
    props: "align|className|gap|justify",
  },
}
