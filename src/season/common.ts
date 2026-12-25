import { removeFileExtension } from '../extensions.js';
import { getLanguageAliasTokens, Language } from '../language.js';
import { sceneReleaseTagExp, upperCaseSourceTagExp } from '../title/boundaries.js';
import { articleOnlyExp, releaseTitleCleaner, removeSceneFlags } from '../title/cleanup.js';
import { releaseGroupSuffixExp } from '../title/patterns.js';
import { createSuffixRemover } from '../utils.js';

const requestInfoExp = /^(?:\[[^\]\r\n]+\])+/;
const edgeTitleSeparatorsExp = /^[\s-]+|(?<![\s-])[\s-]+$/g;
const sixDigitAirDateMatchExp =
  /(?<=[_.-])(?<airdate>(?<!\d)(?<airyear>[1-9]\d{1})(?<airmonth>[0-1][0-9])(?<airday>[0-3][0-9]))(?=[_.-])/i;
const removeTrailingTags = createSuffixRemover(/(?:\s*\[[^\]\r\n]+\])+/);
const leadingRemainderSeparatorsExp = /^[-_.\s\])]+/;
const leadingReleaseMetadataExp =
  /^(?:[ip][-_.\s]+[xh][-. ]?26[45]|(?:1[89]|20)\d{2}|480[ip]|576[ip]|720[ip]|1080[ip]|2160[ip]|WEB(?:[-_. ]?DL|Rip)?|Blu[-_. ]?Ray|HDTV|DVD(?:Rip)?|BDRip|BRRip|[xh][-. ]?26[45]|h[-. ]?26[45]|HEVC|XviD|DD[P+]?[-_. ]?\d|E?-?AC-?3|AAC|DTS|TrueHD|FLAC)\b/i;
// Anime release version glued to the episode number: Show - 07v2 [1080p]
const episodeVersionExp = /^v\d(?=[-_. [(]|$)/i;
const remainderContentExp = /[a-z]/i;
// Brackets left empty after quality tokens are stripped, e.g. `VOSTFR ()` or `[Web][MKV][]`
const emptyBracketsExp = /(?<!\s)\s*(?:\(\s*\)|\[\s*\]|\{\s*\})/g;
// Anime CRC32 hash tags like [27AAA0A0]
const hashTagExp = /(?<!\s)\s*[[(][\dA-F]{8}[\])]/gi;
const episodeNumberWords = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
];

export interface ParsedMatchCollection {
  seriesName: string;
  seriesTitle?: string;
  seasonNumbers?: number[];
  isMultiSeason?: boolean;
  episodeNumbers?: number[];
  isSpecial?: boolean;
  isSeasonExtra?: boolean;
  seasonPart?: number;
  isPartialSeason?: boolean;
  fullSeason?: boolean;
  airDate?: Date;
  releaseTokens?: string;
  remainder?: string;
}

type MatchGroups = NonNullable<RegExpExecArray['groups']>;

export function completeRange(arr: number[]): number[] {
  const uniqArr = [...new Set(arr)];
  if (uniqArr.length === 0) {
    return [];
  }

  const first = Number(uniqArr[0]);
  const last = Number(uniqArr[uniqArr.length - 1]);

  const range = expandIntegerRange(first, last);
  if (range === null) {
    return arr;
  }

  return range;
}

export function normalizeSixDigitAirDate(title: string, simpleTitle: string): string {
  const sixDigitAirDateMatch = sixDigitAirDateMatchExp.exec(title);
  if (!sixDigitAirDateMatch?.groups) {
    return simpleTitle;
  }

  const airYear = sixDigitAirDateMatch.groups.airyear ?? '';
  const airMonth = sixDigitAirDateMatch.groups.airmonth ?? '';
  const airDay = sixDigitAirDateMatch.groups.airday ?? '';
  if (airMonth === '00' && airDay === '00') {
    return simpleTitle;
  }

  const fixedDate = `20${airYear}.${airMonth}.${airDay}`;
  return simpleTitle.replace(sixDigitAirDateMatch.groups.airdate ?? '', fixedDate);
}

export function parseGenericMatchCollection(
  match: RegExpExecArray,
  simpleTitle: string,
): ParsedMatchCollection | null {
  const { groups } = match;
  if (groups === undefined) {
    throw new Error('No match');
  }

  if (hasAirDate(groups)) {
    return parseAirDateGroups(groups, simpleTitle);
  }

  const hasAbsoluteEpisode = hasAnyGroup(groups, 'absoluteepisode', 'absoluteepisode1');
  const hasSeasonPart = hasAnyGroup(groups, 'seasonpart');
  const hasEpisode = hasAnyGroup(groups, 'episode', 'episode1');

  if (hasAbsoluteEpisode) {
    return parseAbsoluteEpisodeGroups(groups, simpleTitle);
  }

  if (hasSeasonPart) {
    return parsePartialSeasonGroups(groups, simpleTitle);
  }

  if (hasEpisode) {
    return parseSeasonEpisodeGroups(groups, simpleTitle);
  }

  return parseSeasonPackGroups(groups, simpleTitle);
}

export function parseAirDateMatch(
  match: RegExpExecArray,
  simpleTitle: string,
): ParsedMatchCollection | null {
  return parseAirDateGroups(requireGroups(match), simpleTitle);
}

export function parseSeasonEpisodeMatch(
  match: RegExpExecArray,
  simpleTitle: string,
): ParsedMatchCollection | null {
  return parseSeasonEpisodeGroups(requireGroups(match), simpleTitle);
}

export function parseSeasonPackMatch(
  match: RegExpExecArray,
  simpleTitle: string,
): ParsedMatchCollection | null {
  return parseSeasonPackGroups(requireGroups(match), simpleTitle);
}

export function parsePartialSeasonMatch(
  match: RegExpExecArray,
  simpleTitle: string,
): ParsedMatchCollection | null {
  return parsePartialSeasonGroups(requireGroups(match), simpleTitle);
}

// In "[Group] Show 10.12.5 S01E02", .12 could start a second number or finish a decimal.
// Prefer the decimal unless the digits start the season (10.16-27) or the next number
// needs them (12.5). In either case there is only one way to continue the list.
const episodeSeparator = String.raw`(?:-(?![ex])|[ex]|\W[ex]){1,2}`;
const absolute = String.raw`\d{2,3}(?!\d)(?:\.\d{1,2}(?!\d)|(?!\.\d{1,2}(?!\d))|(?=\.\d{1,2}${episodeSeparator}\d{2}(?!\d))|(?=\.\d{2}\.\d(?!\d)))`;
const gap = String.raw`[^a-z\d()[!]+`;
const absoluteList = String.raw`(?<absoluteepisode>${absolute})(?:${gap}(?<absoluteepisode1>${absolute}))*`;
const seasonAndEpisode = String.raw`S?(?<season>\d{1,2})${episodeSeparator}(?<episode>\d{2}(?!\d))(?:${episodeSeparator}(?<episode1>\d{2}(?!\d)))*`;

// If there's no season after a list, consume the whole list as title text. Otherwise every
// number would start a new search through all the numbers after it.
const number = String.raw`\d{2,3}(?!\d)(?:\.\d(?!\d))?`;
const skipList = String.raw`${number}(?:${gap}${number})*`;
const absoluteWithSeasonExp = new RegExp(
  String.raw`(?<![^a-z\d()[!])${gap}(?:${absoluteList}[-_.\s]+${seasonAndEpisode}|${skipList})`,
  'gi',
);

export function parseAbsoluteWithSeason(
  prefix: RegExpExecArray,
  simpleTitle: string,
): ParsedMatchCollection | null {
  // Try the optional separator after [Group] first. Leave at least one character for the title.
  const rest = simpleTitle.slice(prefix[0].length);
  for (const start of /^[-_.\s]/.test(rest) ? [1, 0] : [0]) {
    const title = rest.slice(start);
    for (const match of title.slice(1).matchAll(absoluteWithSeasonExp)) {
      if (match.groups?.season) {
        return parseAbsoluteEpisodeGroups(
          { ...match.groups, title: title.slice(0, match.index + 1) },
          simpleTitle,
        );
      }
    }
  }
  return null;
}

export function parseAbsoluteEpisodeMatch(
  match: RegExpExecArray,
  simpleTitle: string,
): ParsedMatchCollection | null {
  return parseAbsoluteEpisodeGroups(requireGroups(match), simpleTitle);
}

function requireGroups(match: RegExpExecArray): MatchGroups {
  const { groups } = match;
  if (groups === undefined) {
    throw new Error('No match');
  }

  return groups;
}

function hasAirDate(groups: MatchGroups): boolean {
  const airYear = Number.parseInt(groupValue(groups, 'airyear') ?? '', 10);
  return airYear >= 1900;
}

function parseAirDateGroups(
  groups: MatchGroups,
  simpleTitle: string,
): ParsedMatchCollection | null {
  const { result } = createBaseResult(groups, simpleTitle);
  let lastTokenIndex = indexOfEnd(simpleTitle, groupValue(groups, 'title') ?? '');
  const airYearText = groupValue(groups, 'airyear');
  const airMonthText = groupValue(groups, 'airmonth');
  const airDayText = groupValue(groups, 'airday');

  if (!airYearText || !airMonthText || !airDayText) {
    return null;
  }

  const airYear = Number.parseInt(airYearText, 10);
  let airMonth = Number.parseInt(airMonthText, 10);
  let airDay = Number.parseInt(airDayText, 10);

  if (airMonth > 12) {
    const tempDay = airDay;
    airDay = airMonth;
    airMonth = tempDay;
  }

  const airDate = new Date(airYear, airMonth - 1, airDay);
  if (!isValidAirDate(airDate, airYear, airMonth, airDay)) {
    return null;
  }

  lastTokenIndex = Math.max(indexOfEnd(simpleTitle, airYearText), lastTokenIndex);
  lastTokenIndex = Math.max(indexOfEnd(simpleTitle, airMonthText), lastTokenIndex);
  lastTokenIndex = Math.max(indexOfEnd(simpleTitle, airDayText), lastTokenIndex);
  result.airDate = airDate;

  return finishResult(result, simpleTitle, lastTokenIndex);
}

function parseSeasonEpisodeGroups(
  groups: MatchGroups,
  simpleTitle: string,
): ParsedMatchCollection | null {
  // Repeated episode tokens capture the first season as `season` and the last as `season1`.
  // A multi-season episode list is unlikely, so let a later pattern try instead.
  const season1 = groupValue(groups, 'season1');
  if (season1 !== undefined && Number(season1) !== Number(groupValue(groups, 'season'))) {
    return null;
  }

  const { result, lastTokenIndex } = createBaseResult(groups, simpleTitle);
  const nextIndex = applySeasonNumbers(result, groups, simpleTitle, lastTokenIndex);
  const episodeResult = applyEpisodeNumbers(result, groups, simpleTitle, nextIndex);
  if (episodeResult === null) {
    return null;
  }

  return finishResult(result, simpleTitle, episodeResult);
}

function parseSeasonPackGroups(
  groups: MatchGroups,
  simpleTitle: string,
): ParsedMatchCollection | null {
  // A descending season range like S03-S01 isn't a pack
  const season1 = groupValue(groups, 'season1');
  if (season1 !== undefined && Number(season1) < Number(groupValue(groups, 'season'))) {
    return null;
  }

  const { result, lastTokenIndex } = createBaseResult(groups, simpleTitle);
  const nextIndex = applySeasonNumbers(result, groups, simpleTitle, lastTokenIndex);

  if (groupValue(groups, 'extras')) {
    result.isSeasonExtra = true;
  }

  result.fullSeason = true;
  return finishResult(result, simpleTitle, nextIndex);
}

function parsePartialSeasonGroups(
  groups: MatchGroups,
  simpleTitle: string,
): ParsedMatchCollection | null {
  const { result, lastTokenIndex } = createBaseResult(groups, simpleTitle);
  const nextIndex = applySeasonNumbers(result, groups, simpleTitle, lastTokenIndex);
  const seasonPart = groupValue(groups, 'seasonpart');

  if (seasonPart) {
    result.seasonPart = Number.parseInt(seasonPart, 10);
    result.isPartialSeason = true;
  } else {
    result.fullSeason = true;
  }

  return finishResult(result, simpleTitle, nextIndex);
}

function parseAbsoluteEpisodeGroups(
  groups: MatchGroups,
  simpleTitle: string,
): ParsedMatchCollection | null {
  const { result, lastTokenIndex } = createBaseResult(groups, simpleTitle);
  let nextIndex = applySeasonNumbers(result, groups, simpleTitle, lastTokenIndex);
  const episodeResult = applyEpisodeNumbers(result, groups, simpleTitle, nextIndex);
  if (episodeResult === null) {
    return null;
  }

  nextIndex = episodeResult;

  const absoluteResult = applyAbsoluteEpisodeNumbers(result, groups);
  if (absoluteResult === null) {
    return null;
  }

  if (absoluteResult.lastCapture) {
    nextIndex = Math.max(indexOfEnd(simpleTitle, absoluteResult.lastCapture), nextIndex);
  }

  return finishResult(result, simpleTitle, nextIndex);
}

function createBaseResult(
  groups: MatchGroups,
  simpleTitle: string,
): {
  result: ParsedMatchCollection;
  lastTokenIndex: number;
} {
  const title = groupValue(groups, 'title') ?? '';
  const seriesName = title
    .replaceAll('.', ' ')
    .replaceAll('_', ' ')
    .replace(requestInfoExp, '')
    .replaceAll(edgeTitleSeparatorsExp, '');

  return {
    result: {
      seriesName,
    },
    lastTokenIndex: indexOfEnd(simpleTitle, title),
  };
}

function applySeasonNumbers(
  result: ParsedMatchCollection,
  groups: MatchGroups,
  simpleTitle: string,
  lastTokenIndex: number,
): number {
  let nextIndex = lastTokenIndex;
  let seasons = [groupValue(groups, 'season'), groupValue(groups, 'season1')]
    .filter(isPresent)
    .map(x => {
      nextIndex = Math.max(indexOfEndAfter(simpleTitle, x, nextIndex), nextIndex);
      return Number(x);
    });

  if (seasons.length > 1) {
    seasons = completeRange(seasons);
  }

  result.seasonNumbers = seasons;
  if (seasons.length > 1) {
    result.isMultiSeason = true;
  }

  return nextIndex;
}

function applyEpisodeNumbers(
  result: ParsedMatchCollection,
  groups: MatchGroups,
  simpleTitle: string,
  lastTokenIndex: number,
): number | null {
  const episodeCaptures = [groupValue(groups, 'episode'), groupValue(groups, 'episode1')].filter(
    isPresent,
  );
  if (episodeCaptures.length === 0) {
    return lastTokenIndex;
  }

  const first = parseEpisodeNumber(episodeCaptures[0]!);
  const last = parseEpisodeNumber(episodeCaptures[episodeCaptures.length - 1]!);
  const range = expandIntegerRange(first, last);
  if (range === null) {
    return null;
  }

  result.episodeNumbers = range;

  let nextIndex = lastTokenIndex;
  for (const episodeCapture of episodeCaptures) {
    nextIndex = Math.max(indexOfEndAfter(simpleTitle, episodeCapture, nextIndex), nextIndex);
  }

  return nextIndex;
}

function applyAbsoluteEpisodeNumbers(
  result: ParsedMatchCollection,
  groups: MatchGroups,
): { lastCapture?: string } | null {
  const absoluteEpisodeCaptures = [
    groupValue(groups, 'absoluteepisode'),
    groupValue(groups, 'absoluteepisode1'),
  ].filter(isPresent);
  if (absoluteEpisodeCaptures.length === 0) {
    return {};
  }

  const first = Number(absoluteEpisodeCaptures[0]);
  const lastCapture = absoluteEpisodeCaptures[absoluteEpisodeCaptures.length - 1] ?? '';
  const last = Number(lastCapture);

  if (!Number.isFinite(first) || !Number.isFinite(last) || first > last) {
    return null;
  }

  if (first % 1 !== 0 || last % 1 !== 0) {
    if (absoluteEpisodeCaptures.length !== 1) {
      return null;
    }

    result.episodeNumbers = [first];
    result.isSpecial = true;
    return { lastCapture };
  }

  const range = expandIntegerRange(first, last);
  if (range === null) {
    return null;
  }

  result.episodeNumbers = range;

  if (groupValue(groups, 'special')) {
    result.isSpecial = true;
  }

  return { lastCapture };
}

function finishResult(
  result: ParsedMatchCollection,
  simpleTitle: string,
  lastTokenIndex: number,
): ParsedMatchCollection {
  const hasTrailingTokens = lastTokenIndex !== -1 && lastTokenIndex < simpleTitle.length;
  // Like Sonarr, fall back to the whole title for release tokens, but only text after the episode
  // tokens can be an episode title remainder.
  const releaseTokens = hasTrailingTokens ? simpleTitle.slice(lastTokenIndex) : simpleTitle;
  const remainder =
    hasTrailingTokens && result.episodeNumbers !== undefined && result.episodeNumbers.length > 0
      ? parseRemainder(releaseTokens)
      : undefined;

  return {
    ...result,
    releaseTokens,
    ...(remainder ? { remainder } : {}),
    seriesTitle: result.seriesName,
  };
}

/**
 * @param hasRemovedTags release tags were stripped from the name after the episode. Without them
 * nothing says a word in the episode title is a tag: Speaking.French.mkv, My.PAL.Joey.mkv
 */
export function parseRemainder(releaseTokens: string, hasRemovedTags = false): string | undefined {
  const withoutHash = removeFileExtension(releaseTokens)
    .replace(episodeVersionExp, '')
    .replaceAll(hashTagExp, '');
  const rawRemainder = removeTrailingTags(withoutHash)
    .replace(releaseGroupSuffixExp, '')
    .replaceAll(emptyBracketsExp, '')
    .replace(leadingRemainderSeparatorsExp, '');
  // Release info, a scene flag or a source tag right after the episode, there is no episode title:
  // Show.S05E09.REAL.PROPER.HDTV
  if (
    leadingReleaseMetadataExp.test(rawRemainder) ||
    `.${rawRemainder}`.search(sceneReleaseTagExp) === 0 ||
    (hasRemovedTags && `.${rawRemainder}`.search(trailingUpperCaseSourceTagExp) === 0)
  ) {
    return undefined;
  }

  // An upper case source tag right in front of the release tags ends the episode title,
  // Episode.Title.PAL.DVDRip. Not Body.Cam, and an upper case name can't tell.
  const sourceTag = hasRemovedTags ? rawRemainder.search(trailingUpperCaseSourceTagExp) : -1;
  const untaggedRemainder =
    sourceTag > 0 && lowerCaseLetterExp.test(rawRemainder.slice(0, sourceTag))
      ? rawRemainder.slice(0, sourceTag)
      : rawRemainder;

  const cleanRemainder = removeSceneFlags(releaseTitleCleaner(untaggedRemainder) ?? '');
  const remainder =
    cleanRemainder && hasRemovedTags ? removeLanguageTags(cleanRemainder) : cleanRemainder;

  return remainder && remainderContentExp.test(remainder) ? remainder : undefined;
}

const lowerCaseLetterExp = /\p{Ll}/u;
const trailingUpperCaseSourceTagExp = new RegExp(
  String.raw`${upperCaseSourceTagExp.source}[-_. ]*$`,
);

const languageMarkerSuffixExp = /(?:^|(?<![-_. ])[-_. ]+)(?:vostfr|multi|dubbed|dl|ml)$/i;
// Built on first use, the language module isn't loaded yet when this one is
let languageTagSuffixExp: RegExp | undefined;

// The release language sits right in front of the release tags, so language words at the end of
// an episode title are tags in any case: Episode.Title.German.DL.1080p, Episode.Title.iTALiAN.720p.
// Short codes are left alone, they are words too (ice, dan, lat).
function removeLanguageTags(remainder: string): string {
  languageTagSuffixExp ??= new RegExp(
    String.raw`(?:^|(?<![-_. ])[-_. ]+)(?:${[
      ...Object.values(Language),
      ...[...getLanguageAliasTokens()].filter(alias => alias.length >= 5),
    ].join('|')})$`,
    'i',
  );

  let title = remainder;
  // One language with the markers around it, German.DL or MULTi.FRENCH. A second language word in
  // front of that is the episode title: Speaking.French.German.DL
  for (const suffixExp of [
    languageMarkerSuffixExp,
    languageMarkerSuffixExp,
    languageTagSuffixExp,
    languageMarkerSuffixExp,
  ]) {
    const shorter = title.replace(suffixExp, '');
    // A language never leaves a lone article behind: The.Russian is the episode title
    if (articleOnlyExp.test(shorter)) {
      break;
    }

    title = shorter;
  }

  return title;
}

function groupValue(groups: MatchGroups, name: string): string | undefined {
  const value = groups[name];
  return value === undefined || value.length === 0 ? undefined : value;
}

function hasAnyGroup(groups: MatchGroups, ...names: string[]): boolean {
  return names.some(name => groupValue(groups, name) !== undefined);
}

function isPresent(value: string | undefined): value is string {
  return value !== undefined;
}

// Miniseries can spell out the part, e.g. "Part.One"
function parseEpisodeNumber(capture: string): number {
  const wordIndex = episodeNumberWords.indexOf(capture.toLowerCase());
  return wordIndex === -1 ? Number(capture) : wordIndex;
}

function expandIntegerRange(first: number, last: number): number[] | null {
  if (!Number.isInteger(first) || !Number.isInteger(last) || first > last) {
    return null;
  }

  return Array.from({ length: last - first + 1 }, (_, index) => index + first);
}

function isValidAirDate(airDate: Date, airYear: number, airMonth: number, airDay: number): boolean {
  if (Number.isNaN(airDate.getTime())) {
    return false;
  }

  if (
    airDate.getFullYear() !== airYear ||
    airDate.getMonth() !== airMonth - 1 ||
    airDate.getDate() !== airDay
  ) {
    return false;
  }

  if (airDate.getTime() > Date.now()) {
    return false;
  }

  return airDate.getTime() >= new Date(1970, 1, 1).getTime();
}

function indexOfEnd(str1: string, str2: string): number {
  if (str2.length === 0) {
    return -1;
  }

  const io = str1.indexOf(str2);
  return io === -1 ? -1 : io + str2.length;
}

function indexOfEndAfter(str1: string, str2: string, startIndex: number): number {
  if (str2.length === 0) {
    return -1;
  }

  const io = str1.indexOf(str2, Math.max(0, startIndex));
  return io === -1 ? -1 : io + str2.length;
}
