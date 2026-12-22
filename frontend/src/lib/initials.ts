/**
 * takes the first letter of the first two words of a name, for example "Anika Rahman" gives "AR".
 * it lives here, so every round name circle in the app shows the same letters.
 */
export function getInitials(name: string): string {
  const letters = name
    // removes spaces at the start and end.
    .trim()
    // cuts the name into words.
    .split(/\s+/)
    // keeps the first two words.
    .slice(0, 2)
    // takes the first letter of each. "Array.from" also handles letters outside english.
    .map((word) => Array.from(word)[0] ?? "")
    .join("")
    .toUpperCase();

  // "?" is a backup for an empty name.
  return letters || "?";
}