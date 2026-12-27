// the colors of the round name circles. one person has one color on every page.

// the five color blends. every class is written in full, so tailwind can find it.
export const AVATAR_GRADIENTS = [
  "from-violet-600 to-purple-500",
  "from-cyan-600 to-blue-600",
  "from-emerald-600 to-cyan-600",
  "from-amber-600 to-red-600",
  "from-pink-600 to-violet-600",
];

/**
 * picks the color from an id number. the same id always gives the same color.
 * "%" is the remainder after dividing, so the answer always points inside the list.
 */
export function avatarColor(id: number): string {
  return AVATAR_GRADIENTS[id % AVATAR_GRADIENTS.length];
}
