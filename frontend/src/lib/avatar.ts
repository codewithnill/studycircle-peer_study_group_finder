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

// the colors of the card that opens over a person. the order is the same as the list above,
// so a violet circle gets a violet card.
// "border" is the glowing edge, "cover" is the strip used when there is no cover photo,
// "button" is darker, so white text stays easy to read, and "glow" is the soft light around the card.
export const CARD_LOOKS = [
  { border: "from-violet-300 via-violet-600 to-purple-500", cover: "from-violet-600 to-purple-500", button: "from-violet-700 to-purple-700", glow: "shadow-violet-500/40" },
  { border: "from-blue-300 via-cyan-600 to-blue-600", cover: "from-cyan-600 to-blue-600", button: "from-cyan-700 to-blue-700", glow: "shadow-cyan-500/40" },
  { border: "from-emerald-300 via-emerald-600 to-cyan-600", cover: "from-emerald-600 to-cyan-600", button: "from-emerald-700 to-cyan-700", glow: "shadow-emerald-500/40" },
  { border: "from-amber-300 via-amber-600 to-red-600", cover: "from-amber-600 to-red-600", button: "from-amber-700 to-red-700", glow: "shadow-amber-500/40" },
  { border: "from-pink-300 via-pink-600 to-violet-600", cover: "from-pink-600 to-violet-600", button: "from-pink-700 to-violet-700", glow: "shadow-pink-500/40" },
];

/**
 * picks the card colors from the same id number as the circle.
 */
export function cardLook(id: number) {
  return CARD_LOOKS[id % CARD_LOOKS.length];
}
