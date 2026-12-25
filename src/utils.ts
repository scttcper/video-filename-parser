const lineBreakExp = /[\r\n\p{Zl}\p{Zp}]/gu;

/**
 * A name is one line. A stray line break would make every pattern that reads to the end of the name
 * fail and backtrack.
 */
export function replaceLineBreaks(name: string): string {
  return name.replaceAll(lineBreakExp, ' ');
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
