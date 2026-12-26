/**
 * First letter of the first name and first letter of the last name.
 * Usernames and emails are split the same way: "alice.partner@x.com" gives "AP".
 * A single word has no last name, so its first two letters are used.
 */
export function initialsOf(name: string | null | undefined): string {
  const words = (name ?? '')
    .replace(/@.*$/, '')
    .split(/[\s._-]+/)
    .filter((word) => /^[\p{L}\p{N}]/u.test(word));
  if (!words.length) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

/** The same name always gets the same colour, 1 to 6. */
export function avatarHue(name: string | null | undefined): number {
  let hash = 0;
  for (const char of (name ?? '').toLowerCase()) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return (hash % 6) + 1;
}
