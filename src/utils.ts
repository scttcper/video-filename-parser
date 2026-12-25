const lineBreakExp = /\r\n?|[\n\u2028\u2029]/g;

/**
 * A name is one line. A stray line break would make every pattern that reads to the end of the name
 * fail and backtrack.
 */
export function replaceLineBreaks(name: string): string {
  return name.replaceAll(lineBreakExp, ' ');
}

// Match backwards from the end, so removing a stack of metadata tags doesn't scan the whole
// title once per tag. The sticky flag pins the lookbehind to the end of this string.
export function createSuffixRemover(pattern: RegExp): (title: string) => string {
  const suffix = new RegExp(`(?<=(${pattern.source}))`, `${pattern.flags}y`);
  return title => {
    suffix.lastIndex = title.length;
    const match = suffix.exec(title)?.[1];
    return match ? title.slice(0, -match.length) : title;
  };
}

export function removeEmpty<T extends object>(obj: T): T {
  const result: Partial<T> = {};

  for (const key in obj) {
    const value = obj[key];
    if (value != null) {
      result[key] = value;
    }
  }

  return result as T;
}
