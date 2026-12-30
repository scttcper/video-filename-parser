import { findTitleSpans } from '../language.js';

// Title words that are also release tags: Cam, Mr.Hollands.Opus, A.Complete.Unknown. Complete is only
// a title word in front of another one, and never in Complete.Series or The.Complete.First.Season.
const tagWordExp =
  /(?<![\p{L}\p{N}])(?:CAM|SCREENER|TELECINE|PAL|OPUS|STEREO|MONO|COMPLETE(?=[-_. ]+[\p{L}\p{N}])(?![-_. ]+(?:[\p{L}\p{N}]+[-_. ]+)?(?:SERIES|SEASONS?|COLLECTION|BOX|SET|PACK)(?![\p{L}\p{N}])))(?![\p{L}\p{N}])/giu;
const lowerCaseLetterExp = /\p{Ll}/u;

/**
 * Blanks out the title words that would be read as a source, audio or disc tag. In a name with
 * lower case an upper case word is a tag the title parser left in the title: Movie Name CAM 2015
 */
export function maskTitleWords(name: string, parsedTitle: string): string {
  if (name.search(tagWordExp) === -1) {
    return name;
  }

  let masked = name;
  for (const { start, end } of findTitleSpans(name, parsedTitle)) {
    const title = name.slice(start, end);
    const hasLowerCase = lowerCaseLetterExp.test(title);
    const maskedTitle = title.replaceAll(tagWordExp, word =>
      hasLowerCase && word === word.toUpperCase() ? word : 'x'.repeat(word.length),
    );
    masked = masked.slice(0, start) + maskedTitle + masked.slice(end);
  }

  return masked;
}
