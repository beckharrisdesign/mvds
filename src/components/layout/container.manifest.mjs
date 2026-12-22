// Container component manifest. Not mirrored in Figma: see `reason`.

export default {
  usage: [
    {
      component: "Container",
      none: "It takes any content at any of its sizes, which TypeScript already checks.",
    },
  ],

  figma: {
    mirrored: false,
    reason: "pure arrangement — width + responsive padding only, no surface to grab in Figma",
    props: "className|size",
  },
}
