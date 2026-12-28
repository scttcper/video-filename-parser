import {
  parseAbsoluteEpisodeMatch,
  parseAbsoluteWithSeason,
  parseAirDateMatch,
  parsePartialSeasonMatch,
  parseSeasonEpisodeMatch,
  parseSeasonPackMatch,
  type ParsedMatchCollection,
} from './common.js';

export interface SeasonPattern {
  name: string;
  regex: RegExp;
  /** Only search through the last token that can end this pattern. */
  prefix?: RegExp | undefined;
  stopOnNull?: boolean;
  parse: (match: RegExpExecArray, simpleTitle: string) => ParsedMatchCollection | null;
}

const airDate = (name: string, regex: RegExp, prefix?: RegExp): SeasonPattern => ({
  name,
  regex,
  prefix,
  stopOnNull: true,
  parse: parseAirDateMatch,
});

const seasonEpisode = (name: string, regex: RegExp, prefix?: RegExp): SeasonPattern => ({
  name,
  regex,
  prefix,
  parse: parseSeasonEpisodeMatch,
});

const seasonPack = (name: string, regex: RegExp): SeasonPattern => ({
  name,
  regex,
  parse: parseSeasonPackMatch,
});

const partialSeason = (name: string, regex: RegExp): SeasonPattern => ({
  name,
  regex,
  parse: parsePartialSeasonMatch,
});

const absoluteEpisode = (name: string, regex: RegExp, prefix?: RegExp): SeasonPattern => ({
  name,
  regex,
  prefix,
  parse: parseAbsoluteEpisodeMatch,
});

// A 3 character gap needs a hyphen and a season can't be followed by .1 (5.1 audio).
// Runs of dots are left behind when quality tokens are stripped.
function multiSeasonPack(marker: RegExp): RegExp {
  const title = String.raw`^(?:\[(?<subgroup>[^\]\r\n]+)\][-_. ]?)?(?<title>[^\r\n](?:[^\r\n]*?(?:(?=Complete Series)|[^-_. \r\n]))??)(?:Complete Series)?[-_. ]+`;
  const first = String.raw`(?:${marker.source})(?<season>\d{1,2}(?!\d))`;
  const rest = String.raw`(?:(?:[-_. ]|[-_. ]?-[-_. ]?)(?:S|(?:Season|Saison|Series|Stagione)[_. ])?(?<season1>\d{1,2}(?!\d|\.\d|[a-z])))+`;
  return new RegExp(title + first + rest, 'i');
}

// A tag in front of the episode list can't satisfy a pattern that needs a tag after it.
// Keep the original title for parsing the remainder, even if the search stops early.
export function matchSeasonPattern(pattern: SeasonPattern, title: string): RegExpExecArray | null {
  const input = pattern.prefix ? pattern.prefix.exec(title)?.[0] : title;
  return input === undefined ? null : pattern.regex.exec(input);
}

// Sonarr's .NET patterns repeat named groups like `(?:E(?<episode>\d+))+` and read every capture.
// JavaScript only keeps the last repetition, so repeated tokens are written as the first token
// followed by a repeated tail: `episode`/`season`/`absoluteepisode` hold the first capture and
// `episode1`/`season1`/`absoluteepisode1` hold the last.
//
// These run on untrusted names, so each one has to fail fast:
// - A title before a run of separators ends in a non-separator, `(?:[^\r\n]*?[^-_. ])??[-_. ]+`.
//   With a plain `[^\r\n]+?` the run is retried from every position inside it.
// - Text in a repeated group matches one way only. `-e` is `\W[ex]` and never `-` then `e`, and
//   `.01` can't be both a decimal and the next number. Two ways double the work per repetition.
// - Patterns that need a closing [tag] look for it before reading the episode list.
export const seasonPatterns: SeasonPattern[] = [
  airDate(
    'daily-airdate-no-title',
    /^(?<airyear>19[6-9]\d|20\d\d)(?<sep>[-_]?)(?<airmonth>0\d|1[0-2])\k<sep>(?<airday>[0-2]\d|3[01])(?!\d)/i,
  ),
  seasonEpisode(
    'multi-part-no-title',
    /^\W*S?(?<season>(?<!\d)(?:\d{1,2}|\d{4})(?!\d))[ex]{1,2}(?<episode>\d{1,3}(?!\d))(?:[ex]{1,2}\d{1,3}(?!\d))*(?:\W*S?(?<season1>(?<!\d)(?:\d{1,2}|\d{4})(?!\d))(?:[ex]{1,2}(?<episode1>\d{1,3}(?!\d)))+)+/i,
  ),
  // S6E1E2, S6.E1-E2, S05E01-02, 2x04x05, 8x01_02. Bare -/_ episodes must end at a separator so
  // episode title numbers like 2-45 or 31st are not read as episodes.
  seasonEpisode(
    'multi-episode-with-title',
    /^(?<title>[^\r\n](?:[^\r\n]*?[^-_. ([\r\n])??)[-_. ([]+S?(?<season>(?<!\d)(?:\d{1,2}|\d{4})(?!\d))[-_. ]?[ex](?!26[45])(?<episode>\d{1,3}(?!\d))(?:(?:[-_. ]?[ex]|[-_](?=\d{1,3}(?![\da-z])))(?!26[45])(?<episode1>\d{1,3}(?!\d)))+/i,
  ),
  seasonEpisode(
    'multi-episode-with-title-and-trailing-info',
    /^(?<title>[^\r\n](?:[^\r\n]*?[a-z\d()[!])??)(?:[^a-z\d()[!]+S?(?<season>(?<!\d)(?:\d{1,2})(?!\d))(?:[ex]|\W[ex]|_){1,2}(?<episode>\d{2,3}(?!\d))(?:(?:(?:[-_]\W?|[^\w-])?[ex]|[-_]{1,2}(?=\d{2,3}(?![\da-z])))(?<episode1>\d{2,3}(?!\d)))+)[^[\]\r\n]*(?:\[[^\]\r\n]+\])(?!\\)/i,
    /^.*\](?!\\)/,
  ),
  seasonEpisode(
    'multi-episode-no-title',
    /^S?(?<season>(?<!\d)(?:\d{1,2}|\d{4})(?!\d))(?:[-_]|[ex]){1,2}(?<episode>\d{2,3}(?!\d))(?:(?:[-_]|[ex]){1,2}(?<episode1>\d{2,3}(?!\d)))+/i,
  ),
  seasonEpisode(
    'single-episode-no-title',
    /^(?:S?(?<season>(?<!\d)(?:\d{1,2}|\d{4})(?!\d))(?:(?:[-_ ]?[ex])(?<episode>\d{2,3}(?!\d))))/i,
  ),
  // Explicit season words take precedence over absolute episode ranges, including
  // Season 01 Episode 05-06 and Seasons 1-3.
  seasonPack(
    'season-word-range',
    multiSeasonPack(/(?:Seasons?|Saison|Stagione)[_. ]+(?=\d{1,2}-\d)/),
  ),
  seasonEpisode(
    'season-episode-words',
    /^(?:\[(?<subgroup>[^\]\r\n]+)\][-_. ]?)?(?<title>(?:[^\r\n]*?[a-z\d()[])??)[^a-z\d()[]+(?:Season|Saison|Stagione)[\W_]*(?<season>\d{1,2})[\W_]+Episode[\W_]+(?<episode>\d{1,2}(?!\d))(?:(?:-|[_. ](?!\d\.\d(?!\d)))(?<episode1>\d{1,2}(?!\d)))*/i,
  ),
  absoluteEpisode(
    'anime-subgroup-title-episode-absolute',
    /^(?:\[(?<subgroup>[^\]\r\n]+)\][-_. ]?)(?<title>[^\r\n]+?)[-_. ](?:Episode)[-_. ]+(?<absoluteepisode>(?<!\d)\d{2,3}(\.\d{1,2})?(?!\d))(?:[-_. ]+(?<absoluteepisode1>(?<!\d)\d{2,3}(\.\d{1,2})?(?!\d)))*[-_. ]*(?<hash>\[\w{8}\])?(?:$|\.)?/i,
  ),
  {
    name: 'anime-subgroup-absolute-plus-season-episode',
    regex: /^\[(?<subgroup>[^\]\r\n]+)\]/,
    parse: parseAbsoluteWithSeason,
  },
  absoluteEpisode(
    'anime-subgroup-season-episode-plus-absolute',
    /^(?:\[(?<subgroup>[^\]\r\n]+)\][-_.\s]?)(?<title>[^\r\n](?:[^\r\n]*?[a-z\d()[!])??)[^a-z\d()[!]+(?:S?(?<season>(?<!\d)\d{1,2}(?!\d))(?:-(?![ex])|[ex]|\W[ex]){1,2}(?<episode>\d{2}(?!\d))(?:(?:-(?![ex])|[ex]|\W[ex]){1,2}(?<episode1>\d{2}(?!\d)))*)[-_.\s]+(?<absoluteepisode>(?<!\d)\d{2,3}(\.\d{1,2})?(?!\d))(?:[-_.\s]+(?<absoluteepisode1>(?<!\d)\d{2,3}(\.\d{1,2})?(?!\d)))*[^\r\n]*(?:$|\.)/i,
  ),
  seasonEpisode(
    'anime-subgroup-season-episode',
    /^(?:\[(?<subgroup>[^\]\r\n]+)\][-_.\s]?)(?<title>[^\r\n](?:[^\r\n]*?[a-z\d()[!])??)[^a-z\d()[!]+(?:S?(?<season>(?<!\d)\d{1,2}(?!\d))(?:[ex]|\W[ex]){1,2}(?<episode>\d{2}(?!\d))(?:(?:[ex]|\W[ex]){1,2}(?<episode1>\d{2}(?!\d)))*)[\s.][^\r\n]*(?:$|\.)/i,
  ),
  // Anime batches separated with a tilde: [SubGroup] Title - 01~10
  absoluteEpisode(
    'anime-subgroup-title-tilde-batch',
    /^\[(?<subgroup>[^\]\r\n]+)\][-_. ]?(?<title>[^\r\n]+?) - (?<!(?:[-_. ]|\b0\d+) - )[-_. ]?(?<absoluteepisode>\d{2,4}(\.\d{1,2})?(?!\d))\s?~\s?(?<absoluteepisode1>\d{2,4}(\.\d{1,2})?(?!\d))(?:[-_. ]+(?<special>special|ova|ovd))?[^\r\n]*(?:$|\.mkv)/i,
  ),
  absoluteEpisode(
    'anime-subgroup-title-with-trailing-number',
    /^\[(?<subgroup>[^\]\r\n]+)\][-_. ]?(?<title>[^-\r\n]*?\d)[-_. ]+(?<absoluteepisode>\d{3}(\.\d{1,2})?(?!\d))(?:[-_. ]?(?<absoluteepisode1>\d{3}(\.\d{1,2})?(?!\d)))*(?:[-_. ]+(?<special>special|ova|ovd))?[^\r\n]*(?:$|\.mkv)/i,
  ),
  absoluteEpisode(
    'anime-subgroup-title-dash-absolute',
    /^\[(?<subgroup>[^\]\r\n]+)\][-_. ]?(?<title>[^\r\n]+?)[. ]-[. ](?<absoluteepisode>\d{2,3}(\.\d{1,2})?(?!\d|[-]))(?:[. ]-[. ](?<absoluteepisode1>\d{2,3}(\.\d{1,2})?(?!\d|[-])))*(?:[-_. ]+(?<special>special|ova|ovd))?[^\r\n]*(?:$|\.mkv)/i,
  ),
  seasonPack(
    'anime-subgroup-multi-season-pack',
    /^\[(?<subgroup>[^\]\r\n]+)\][-_. ]?(?<title>[^\r\n](?:[^\r\n]*?[^-_. \r\n])??)[-_. ]+S(?<season>(?<!\d)\d{1,2}(?!\d))(?:(?:-S?|[-_. ]{1,3}S)(?<season1>(?<!\d)\d{1,2}(?!\d)))+/i,
  ),
  partialSeason(
    'anime-subgroup-partial-season-pack',
    /^\[(?<subgroup>[^\]\r\n]+)\][-_. ]?(?<title>[^\r\n](?:[^\r\n]*?\w)??)\W+S(?<season>(?<!\d)\d{1,2}(?!\d))\W+(?:(?:(?:Part|Vol)\W?|e(?<!\d\W+e)|p)(?<seasonpart>\d{1,2}(?!\d)))+/i,
  ),
  absoluteEpisode(
    'anime-subgroup-title-dash-absolute-range',
    /^\[(?<subgroup>[^\]\r\n]+)\][-_. ]?(?<title>[^-\r\n]+?) - (?<!(?:[-_. ]|\b0\d+) - )[-_. ]?(?<absoluteepisode>\d{2,3}(\.\d{1,2})?(?!\d))(?:[-_. ]?(?<absoluteepisode1>\d{2,3}(\.\d{1,2})?(?!\d)))*(?:[-_. ]+(?<special>special|ova|ovd))?[^\r\n]*(?:$|\.mkv)/i,
  ),
  seasonPack(
    'anime-subgroup-title-season-pack',
    /^\[(?<subgroup>[^\]\r\n]+)\][-_. ]?(?<title>[^\r\n](?:[^\r\n]*?[^-_. \r\n])??)[-_. ]+S(?<season>(?<!\d)(?:\d{1,2}|\d{4})(?![ex]?\d))[^\r\n]+?(?:$|\.mkv)/i,
  ),
  // Title [Season 3] or [Group] Title (Season 1)
  seasonPack(
    'season-only-bracketed',
    /^(?:\[(?<subgroup>[^\]\r\n]+)\][-_. ])?(?<title>[^\r\n](?:[^\r\n]*?[^-_. \r\n])??)[-_. ]+?[[(](?:S|Season|Saison|Series|Stagione|Sezon)[-_. ]?(?<season>\d{1,2}(?![-_. ]?\d))(?:[-_. )\]]|$)+(?<extras>EXTRAS|SUBPACK)?(?!\\)/i,
  ),
  absoluteEpisode(
    'anime-subgroup-title-absolute',
    /^\[(?<subgroup>[^\]\r\n]+)\][-_. ]?(?<title>[^\r\n](?:[^\r\n]*?[^-_. \r\n])??)[-_. ]+(?:\([-_. ]?)?#?(?<absoluteepisode>\d{2,3}(\.\d{1,2})?(?!\d))(?:[-_. ]?#?(?<absoluteepisode1>\d{2,3}(\.\d{1,2})?(?!\d)))*\)?(?:[-_. ]+(?<special>special|ova|ovd))?[^\r\n]*(?:$|\.mkv)/i,
  ),
  seasonEpisode(
    'multi-episode-repeated',
    /^(?<title>[^\r\n](?:[^\r\n]*?[a-z\d()[!])??)[^a-z\d()[!]+S?(?<season>(?<!\d)(?:\d{1,2}|\d{4})(?!\d))(?:[ex]|[-_. ]e){1,2}(?<episode>\d{1,3}(?!\d))(?:(?:[ex]|[-_. ]e){1,2}\d{1,3}(?!\d))*(?:[^a-z\d()[!]+S?(?<season1>(?<!\d)(?:\d{1,2}|\d{4})(?!\d))(?:(?:[ex]|[-_. ]e){1,2}(?<episode1>\d{1,3}(?!\d)))+)+/i,
  ),
  // An E or X between season and episode: anything not followed by another episode number is the
  // episode title (Big.Love.1x07.Eviction, Stargate_Atlantis_4x16_Trio). A number further on
  // after separators is still left to the multi episode and anime patterns (Title_10x14_-_214).
  seasonEpisode(
    'single-episode-with-title',
    /^(?<title>[^\r\n](?:[^\r\n]*?[a-z\d()[!])??)(?:[^a-z\d()[!]+S?(?<season>(?<!\d)(?:\d{1,2})(?!\d))(?!_{1,2}\d)(?:[ex]|\W[ex]|_){1,2}(?<episode>(?!265|264)\d{2,3}(?!\d|(?:[ex]|\W[ex]|_|-){1,3}\d)))/i,
  ),
  // Only underscores between season and episode, like Sonarr this is strict about what follows so
  // dates and numbers in titles stay out (Show_2019_10_23_Guest, Turning_Point_9_11_and_the_War)
  seasonEpisode(
    'single-episode-underscore-with-title',
    /^(?<title>[^\r\n](?:[^\r\n]*?[a-z\d()[!])??)(?:[^a-z\d()[!]+S?(?<season>(?<!\d)(?:\d{1,2})(?!\d))_{1,2}(?<episode>(?!265|264)\d{2,3}(?!\d|(?:[ex]|\W[ex]|_|-){1,2})))/i,
  ),
  absoluteEpisode(
    'anime-title-season-episode-plus-absolute-subgroup',
    /^(?<title>[^\r\n](?:[^\r\n]*?[a-z\d()[!])??)[^a-z\d()[!]+(?:S?(?<season>(?<!\d)\d{1,2}(?!\d))(?:(?:[ex]|\W[ex]){1,2}(?<episode>(?<!\d)\d{2}(?!\d))))[-_. ]+(?=[^[\]\r\n]*\[[^\]\r\n]+\](?:$|\.mkv))(?<absoluteepisode>(?<!\d)\d{3}(\.\d{1,2})?(?!\d))(?:[-_. ]+(?<absoluteepisode1>(?<!\d)\d{3}(\.\d{1,2})?(?!\d)))*[^[\]\r\n]*\[(?<subgroup>[^\]\r\n]+)\](?:$|\.mkv)/i,
    /^.*\](?=$|\.mkv)/i,
  ),
  absoluteEpisode(
    'anime-title-episode-absolute-subgroup',
    /^(?<title>[^\r\n]+?)[-_. ]Episode[-_. ]+(?=[^[\]\r\n]*\[[^\]\r\n]+\])(?<absoluteepisode>\d{2,3}(?:\.\d{1,2}(?!\d)|(?!\d|\.\d{1,2}(?!\d))))(?:[-_. ]+(?<absoluteepisode1>\d{2,3}(?:\.\d{1,2}(?!\d)|(?!\d|\.\d{1,2}(?!\d)))))*[^[\]\r\n]*\[(?<subgroup>[^\]\r\n]+)\][^\r\n]*(?:$|\.)/i,
    /^.*\]/,
  ),
  absoluteEpisode(
    'anime-title-absolute-subgroup-hash',
    /^(?<title>[^\r\n](?:[^\r\n]*?[^-_.\s])??)[-_.\s]+(?=[^[\]\r\n]*\[[^\]\r\n]+\])(?<absoluteepisode>\d{3}(\.\d{1,2})(?!\d))(?:[-_.\s]+(?<absoluteepisode1>\d{3}(\.\d{1,2})(?!\d)))*[^[\]\r\n]*\[(?<subgroup>[^\]\r\n]+)\][^\r\n]*(?:$|\.)/i,
    /^.*\]/,
  ),
  absoluteEpisode(
    'anime-absolute-ep-range',
    /^(?:\[(?<subgroup>[^\]\r\n]+)\][-_. ]?)?(?<title>[^\r\n](?:[^\r\n]*?[^_.\s])??)[_.\s]+(?:e|ep)(?<absoluteepisode>\d{2,3}(\.\d{1,2})?)-(?<absoluteepisode1>(?<!\d)\d{1,2}(\.\d{1,2})?(?!\d|-))[^\r\n]*(?:$|\.)/i,
  ),
  absoluteEpisode(
    'anime-absolute-number-range',
    /^(?:\[(?<subgroup>[^\]\r\n]+)\][-_. ]?)?(?<title>[^\r\n](?:[^\r\n]*?[^_. \r\n])??)[_. ]+(?<absoluteepisode>(?<!\d)\d{1,2}(\.\d{1,2})?(?!\d))-(?<absoluteepisode1>(?<!\d)\d{1,2}(\.\d{1,2})?(?!\d|-))[-_. ]*(?<hash>\[\w{8}\])?(?:$|\.)?/i,
  ),
  absoluteEpisode(
    'anime-title-absolute-hash',
    /^(?<title>[^\r\n](?:[^\r\n]*?[^-_.\s])??)[-_.\s]+(?=[^[\]\r\n]*\[\w{8}\](?:$|\.))(?<absoluteepisode>\d{2,3}(?:\.\d{1,2}(?!\d)|(?!\d|\.\d{1,2}[-_.\s])))(?:[-_.\s]+(?<absoluteepisode1>\d{2,3}(?:\.\d{1,2}(?!\d)|(?!\d|\.\d{1,2}[-_.\s]))))*(?:[-_. ]+(?<special>special|ova|ovd))?[-_. ]+[^[\]\r\n]*(?<hash>\[\w{8}\])(?:$|\.)/i,
    /^.*\[\w{8}\](?=$|\.)/,
  ),
  seasonEpisode(
    'airdate-plus-season-episode',
    /^(?<title>[^\r\n](?:[^\r\n]*?\w)??)?\W*(?<airdate>\d{4}\W+[0-1][0-9]\W+[0-3][0-9])(?!\W+[0-3][0-9])[-_. ](?:s?(?<season>(?<!\d)(?:\d{1,2})(?!\d)))(?:[ex](?<episode>(?<!\d)(?:\d{1,3})(?!\d)))/i,
  ),
  // Stop at the last possible episode so a list of dates is only read once.
  airDate(
    'airdate-and-season-episode',
    /^(?<title>[^\r\n](?:[^\r\n]*?\w)??)?\W*(?<airyear>\d{4})\W+(?<airmonth>[0-1][0-9])\W+(?<airday>[0-3][0-9])(?!\W+[0-3][0-9])[^\r\n]*?(?:s?(?<season>(?<!\d)(?:\d{1,2})(?!\d)))(?:[ex](?<episode>(?<!\d)(?:\d{1,3})(?!\d)))/i,
    /^.*(?<!\d)\d{1,2}[ex]\d{1,3}(?!\d)/i,
  ),
  // TJET wrestling: Title E76 2024 08 08 ... [TJET], the air date identifies the episode
  airDate(
    'absolute-episode-and-airdate',
    /^(?<title>[^\r\n]+?)?[-_. ]e\d{2,3}(?!\d)[-_. ](?<airyear>\d{4})\W+(?<airmonth>[0-1][0-9])\W+(?<airday>[0-3][0-9])(?!\W+[0-3][0-9])[^\r\n]+?\[[a-z]+\]/i,
    /^.*\[[a-z]+\]/i,
  ),
  seasonEpisode(
    'four-digit-season-s-episode',
    /^(?<title>[^\r\n](?:[^\r\n]*?[a-z\d()[!])??)(?:[^a-z\d()[!]+S(?<season>(?<!\d)(?:\d{4})(?!\d))(?:e|\We|_){1,2}(?<episode>\d{2,3}(?!\d))(?:(?:-(?!e)|e|\We|_){1,2}(?<episode1>\d{2,3}(?!\d)))*)\W?(?!\\)/i,
  ),
  seasonEpisode(
    'four-digit-season-x-episode',
    /^(?<title>[^\r\n](?:[^\r\n]*?[a-z\d()[!])??)(?:[^a-z\d()[!]+(?<season>(?<!\d)(?:\d{4})(?!\d))(?:x|\Wx){1,2}(?<episode>\d{2,3}(?!\d))(?:(?:-(?!x)|x|\Wx|_){1,2}(?<episode1>\d{2,3}(?!\d)))*)\W?(?!\\)/i,
  ),
  // Title.S01.05
  seasonEpisode(
    'season-dot-episode',
    /^(?<title>[^\r\n](?:[^\r\n]*?[a-z\d()[!])??)[^a-z\d()[!]+S(?<season>(?<!\d)\d{2}(?!\d))\.(?<episode>\d{2,3}(?!\d))(?:[-_. ]|$)/i,
  ),
  // S01-S04, Season 01 - Season 07. Series can end an anime title, so try it here.
  seasonPack('multi-season-pack', multiSeasonPack(/S|(?:Seasons?|Saison|Series|Stagione)[_. ]/)),
  // Blu-ray/DVD disc rips: Monk.S03D04.DUAL.COMPLETE.BLURAY-iFPD is disc 4 of season 3
  partialSeason(
    'season-disc-pack',
    /^(?<title>[^\r\n](?:[^\r\n]*?[^-_. \r\n])??)[-_. ]+S(?<season>(?<!\d)\d{1,2}(?!\d))D(?<seasonpart>\d{1,3}(?!\d))(?:[-_. ]|$)/i,
  ),
  partialSeason(
    'partial-season-pack',
    /^(?<title>[^\r\n](?:[^\r\n]*?\w)??)(?:\W+S(?<season>(?<!\d)(?:\d{1,2})(?!\d))\W+(?:(?:(?:Part|Vol)\W?|e(?<!\d\W+e)|p)(?<seasonpart>\d{1,2}(?!\d)))+)/i,
  ),
  // Anime 4 digit absolute episodes, a 19xx/20xx year is not treated as an episode
  absoluteEpisode(
    'anime-subgroup-four-digit-absolute-range',
    /^\[(?<subgroup>[^\]\r\n]+)\][-_. ]?(?<title>[^\r\n](?:[^\r\n]*?[^-_. \r\n])??)[-_. ]+?\(?(?!(?:19|20)\d{2}(?!\d))(?<absoluteepisode>\d{4}(\.\d{1,2})?(?!\d))-(?<absoluteepisode1>\d{4}(\.\d{1,2})?(?!\d))\)?/i,
  ),
  absoluteEpisode(
    'anime-subgroup-four-digit-absolute',
    /^\[(?<subgroup>[^\]\r\n]+)\][-_. ]?(?<title>[^\r\n](?:[^\r\n]*?[^-_. \r\n])??)[-_. ]+?(?!(?:19|20)\d{2}(?!\d))(?<absoluteepisode>\d{4}(\.\d{1,2})?(?!\d))/i,
  ),
  seasonEpisode(
    'miniseries-multi-episode',
    /^(?<title>[^\r\n]+?)(?:[-._ ][e])(?<episode>\d{2,3}(?!\d))(?:(?:-?[e])(?<episode1>\d{2,3}(?!\d)))+/i,
  ),
  seasonEpisode(
    'five-digit-episode-with-title',
    /^(?:(?<title>[^\r\n](?:[^\r\n]*?[^-_.\s])??)[-_.\s]+)(?:S?(?<season>(?<!\d)\d{1,2}(?!\d)))(?:(?:-(?![ex])|[ex]|\W[ex]|_){1,2}(?<episode>(?<!\d)\d{5}(?!\d)))/i,
  ),
  seasonEpisode(
    'five-digit-multi-episode-with-title',
    /^(?:(?<title>[^\r\n](?:[^\r\n]*?[^-_.\s])??)[-_.\s]+)(?:S?(?<season>(?<!\d)\d{1,2}(?!\d)))(?:[-_. ]{1,3}ep){1,2}(?<episode>(?<!\d)\d{5}(?!\d))(?:(?:[-_. ]{1,3}ep){1,2}(?<episode1>(?<!\d)\d{5}(?!\d)))*/i,
  ),
  airDate(
    'ymd-airdate',
    /^(?<title>[^\r\n](?:[^\r\n]*?\w)??)?\W*(?<airyear>\d{4})[-_. ]+(?<airmonth>[0-1][0-9])[-_. ]+(?<airday>[0-3][0-9])(?![-_. ]+[0-3][0-9])/i,
  ),
  absoluteEpisode(
    'anime-title-four-digit-absolute-subgroup',
    /^(?<title>[^\r\n](?:[^\r\n]*?[^-_. \r\n])??)[-_. ]+(?!(?:19|20)\d{2}(?!\d))(?<absoluteepisode>(?<!\d)\d{4}(?!\d))[-_. ]\[(?<subgroup>[^\]\r\n]+)\]/i,
  ),
  // Long running anime without a subgroup: Title - 1001 [1080p], Title - 1000-1001 (1080p). Only
  // numbers from 1000 that are followed by a bracket, paren or the end, so scene style
  // Title.1013.720p and Title - 1012 - Episode Title stay season and episode.
  absoluteEpisode(
    'anime-title-dash-four-digit-absolute',
    /^(?<title>[^\r\n]+?) - (?!(?:19|20)\d{2}(?!\d))(?<absoluteepisode>(?<!\d)[1-9]\d{3})(?:\s?[-~]\s?(?<absoluteepisode1>[1-9]\d{3}))?(?!\d)(?:v\d)?(?=\s*(?:[[(]|$))/i,
  ),
  seasonEpisode(
    'miniseries-year-title-part-number',
    /^(?<title>[^\r\n]+?\d{4})\W+(?:Part\W?|e)(?<episode>\d{1,2}(?!\d))(?:(?:Part\W?|e)(?<episode1>\d{1,2}(?!\d)))*/i,
  ),
  // Title.S001E01 or Title.S001E01-E02
  seasonEpisode(
    'three-digit-season-multi-episode',
    /^(?<title>[^\r\n](?:[^\r\n]*?[^-_. \r\n])??)[-_. ]+S(?<season>(?<!\d)\d{3}(?!\d))E(?<episode>(?<!\d)\d{2}(?!\d))(?:-[ex](?<episode1>(?<!\d)\d{2}(?!\d)))?(?:[_. ]|$)(?!\\)/i,
  ),
  seasonEpisode(
    'miniseries-x-of-y',
    /^(?<title>[^\r\n](?:[^\r\n]*?\w)??)(?:\W+(?:(?<episode>(?<!\d)\d{1,2}(?!\d))of\d+)+)/i,
  ),
  seasonEpisode(
    'multi-episode-square-brackets',
    /^(?<title>(?:[^\r\n]*?[^-._ \r\n])??)[-._ ]+\[S(?<season>(?<!\d)\d{2}(?!\d))[E-]{1,2}(?<episode>(?<!\d)\d{2}(?!\d))(?:[E-]{1,2}(?<episode1>(?<!\d)\d{2}(?!\d)))*\]/i,
  ),
  seasonEpisode(
    'multi-episode-no-space-before-season',
    /^(?<title>[^\r\n]*?)S(?<season>(?<!\d)\d{2}(?!\d))E(?<episode>(?<!\d)\d{2}(?!\d))(?:E(?<episode1>(?<!\d)\d{2}(?!\d)))*/i,
  ),
  seasonEpisode(
    'single-episode-ep-label',
    /^(?<title>[^\r\n]*?)(?:\W?|_)S(?<season>(?<!\d)\d{1,2}(?!\d))[\W_]?Ep?[ ._]?(?<episode>(?<!\d)\d{1,2}(?!\d))/i,
  ),
  seasonEpisode(
    'three-digit-season',
    /^(?<title>[^\r\n]*?)(?:\W?|_)S(?<season>(?<!\d)\d{3}(?!\d))[\W_]?E(?<episode>(?<!\d)\d{1,2}(?!\d))/i,
  ),
  seasonEpisode(
    'separated-season-and-episode',
    /^(?<title>[^\r\n](?:[^\r\n]*?[^-_.\s])??)[-_.\s]+S(?<season>\d{2}(?!\d))(\W-\W)E(?<episode>(?<!\d)\d{2}(?!\d))(?!\\)/i,
  ),
  seasonEpisode(
    'season-episode-square-brackets',
    /^(?<title>[^\r\n](?:[^\r\n]*?[a-z\d()[!])??)(?:[^a-z\d()[!]+\[S?(?<season>(?<!\d)\d{1,2}(?!\d))(?:-(?![ex])|[ex]|\W[ex]|_){1,2}(?<episode>(?<!\d)\d{2}(?!\d|i|p))(?:(?:-(?![ex])|[ex]|\W[ex]|_){1,2}(?<episode1>(?<!\d)\d{2}(?!\d|i|p)))*\])\W?(?!\\)/i,
  ),
  absoluteEpisode(
    'anime-title-with-season-number-absolute',
    /^(?<title>[^\r\n]+?S\d{1,2})[-_. ]{3,}(?:EP)?(?<absoluteepisode>\d{2,3}(\.\d{1,2})?(?!\d|[-]))/i,
  ),
  absoluteEpisode(
    'anime-french-title-single-episode',
    /^(?:\[(?<subgroup>[^\]\r\n]+)\][-_. ]?)?(?<title>[^\r\n](?:[^\r\n]*?[^-_. \r\n])??)[-_. ]+(?:Episode[-_. ]+)(?<absoluteepisode>\d{1}(\.\d{1,2})?(?!\d))/i,
  ),
  seasonPack(
    'season-only-followed-by-year',
    /^(?<title>[^\r\n](?:[^\r\n]*?[^-_. \r\n])??)[-_. ]+?(?:S|Season|Saison|Series|Stagione)[-_. ]?(?<season>\d{1,2}(?=[-_. ]\d{4}[-_. ]+))(?<extras>EXTRAS|SUBPACK)?(?!\\)/i,
  ),
  seasonPack(
    'season-only',
    /^(?<title>[^\r\n](?:[^\r\n]*?[^-_. /\r\n])??)[-_. /]+?(?:S|Season|Saison|Series|Stagione)[-_. ]?(?<season>\d{1,2}(?![-_. ]?\d))(?:[-_. /]|$)+(?<extras>EXTRAS|SUBPACK)?(?!\\)/i,
  ),
  seasonPack(
    'four-digit-season-only',
    /^(?<title>[^\r\n](?:[^\r\n]*?[^-_. \r\n])??)[-_. ]+?(?:S|Season|Saison|Series|Stagione)[-_. ]?(?<season>\d{4}(?![-_. ]?\d))(\W+|_|$)(?<extras>EXTRAS|SUBPACK)?(?!\\)/i,
  ),
  // Spanish tracker releases: Series - Temporada 1 [HDTV][Cap.101] or Series [HDTV][Cap.111_120]
  seasonEpisode(
    'spanish-temporada-cap',
    /^(?=[^\r\n]*\[Cap[-_. ])(?<title>[^\r\n](?:[^\r\n]*?(?:(?=\[)|[^-_. \r\n]))??)(?:[-_. ]+?Temporada[^\r\n]+?|\[[^\]\r\n]*\])\[Cap[-_. ]+(?<season>(?<!\d)\d{1,2})(?<episode>(?<!e|x)(?:[1-9][0-9]|[0][1-9]))(?:[-_. ]+(?<season1>(?<!\d)\d{1,2})(?<episode1>(?<!e|x)(?:[1-9][0-9]|[0][1-9])))*\]/i,
  ),
  seasonEpisode(
    'three-digit-episode-numbering',
    /^(?<title>[^\r\n](?:[^\r\n]*?[^_.\r\n])??)?[_.]+(?<season>(?<!\d)[1-9])(?<episode>[1-9][0-9]|[0][1-9])(?![a-z\d])(?:[_.]+(?<season1>(?<!\d)[1-9])(?<episode1>[1-9][0-9]|[0][1-9])(?![a-z\d]))*(?:[_.]|$)/i,
  ),
  seasonEpisode(
    'four-digit-episode-number-no-title',
    /^(?:S?(?<season>(?<!\d)\d{1,2}(?!\d))(?:-(?![ex])|[ex]|\W[ex]|_){1,2}(?<episode>\d{4}(?!\d|i|p))(?:(?:-(?![ex])|[ex]|\W[ex]|_){1,2}(?<episode1>\d{4}(?!\d|i|p)))*)(\W+|_|$)(?!\\)/i,
  ),
  seasonEpisode(
    'four-digit-episode-number-with-title',
    /^(?<title>[^\r\n](?:[^\r\n]*?[a-z\d()[!])??)(?:[^a-z\d()[!]+S?(?<season>(?<!\d)\d{1,2}(?!\d))(?:-(?![ex])|[ex]|\W[ex]|_){1,2}(?<episode>\d{4}(?!\d|i|p))(?:(?:-(?![ex])|[ex]|\W[ex]|_){1,2}(?<episode1>\d{4}(?!\d|i|p)))*)\W?(?!\\)/i,
  ),
  // Turkish tracker releases: 01 BLM, 3. Blm, 04.Bolum
  absoluteEpisode(
    'turkish-bolum',
    /^(?<title>[^\r\n]+?)[_. ](?<absoluteepisode>\d{1,4})[_. ]+(?:BLM|B[oö]l[uü]m)/i,
  ),
  airDate(
    'mdy-airdate',
    /^(?<title>[^\r\n](?:[^\r\n]*?\w)??)?\W*(?<airmonth>[0-1][0-9])[-_. ]+(?<airday>[0-3][0-9])[-_. ]+(?<airyear>\d{4})(?!\d)/i,
  ),
  // Title.E195 or Title E1206
  absoluteEpisode(
    'anime-title-e-absolute',
    /^(?:\[(?<subgroup>[^\]\r\n]+)\][-_. ]?)?(?<title>[^\r\n](?:[^\r\n]*?[^-_.\s])??)[-_.\s]+(?:e|ep)(?<absoluteepisode>(?:\d{3}|\d{4})(\.\d{1,2})?)(?:[-_.\s]+(?:e|ep)(?<absoluteepisode1>(?:\d{3}|\d{4})(\.\d{1,2})?))*[-_. ]/i,
  ),
  seasonEpisode(
    'four-digit-scene-numbering',
    /^(?<title>[^\r\n](?:[^\r\n]*?[^-_. \r\n])??)?(?:[-_. ]*(?<!\d-)(?<season>(?<!\d|\(|\[|e|x)\d{2})(?<episode>(?<!e|x)(?:[1-9][0-9]|[0][1-9])(?!p|i|\d|\)|\]|\W\d|\W(?:e|ep|x)\d)))+([-_. ]+|$)(?!\\)/i,
  ),
  // Dutch/Flemish: Series Se.1 afl.2-3-4, Series Se.3 afl.3 en 4
  seasonEpisode(
    'dutch-season-afl',
    /^(?<title>[^\r\n]+?)[-_. ]Se\.(?<season>(?<!\d)(?:\d{1,2}|\d{4})(?!\d))[-_ ]?afl\.(?<episode>\d{1,3}(?!\d))(?:(?:-|[-_ ]en[-_ ])(?<episode1>\d{1,3}(?!\d)))*/i,
  ),
  seasonEpisode(
    'single-digit-episode',
    /^(?<title>(?:[^\r\n]*?[a-z\d()[!])??)[^a-z\d()[!]+S?(?<season>(?<!\d)\d{1,2}(?!\d))(?:-|[ex]){1,2}(?<episode>\d{1})(?:(?:[^a-z\d()[!]+S?(?<season1>(?<!\d)\d{1,2}(?!\d)))?(?:-|[ex]){1,2}(?<episode1>\d{1}))*(\W+|_|$)(?!\\)/i,
  ),
  seasonEpisode(
    'itunes-season-folder',
    /^(?:Season[-_.\s](?<season>(?<!\d)\d{1,2}(?!\d)))[-_.\s](?<episode>(?<!\d)\d{1,2}(?!\d))/i,
  ),
  seasonEpisode(
    'itunes-season-episode',
    /^(?:(?<season>(?<!\d)(?:\d{1,2})(?!\d))(?:-(?<episode>\d{2,3}(?!\d))))/i,
  ),
  seasonEpisode(
    'miniseries-part-number',
    /^(?<title>[^\r\n](?:[^\r\n]*?\w)??)\W+(?:Part\W?|e(?<!\d\W+e))(?<episode>\d{1,2}(?!\d))(?:(?:Part\W?|e(?<!\d\W+e))(?<episode1>\d{1,2}(?!\d)))*/i,
  ),
  seasonEpisode(
    'miniseries-part-word',
    /^(?<title>[^\r\n](?:[^\r\n]*?\w)??)(?:\W+(?:Part[-._ ](?<episode>One|Two|Three|Four|Five|Six|Seven|Eight|Nine)(?:[-._ ]|$)))/i,
  ),
  absoluteEpisode(
    'anime-absolute-ep-label',
    /^(?:\[(?<subgroup>[^\]\r\n]+)\][-_. ]?)?(?<title>[^\r\n](?:[^\r\n]*?[^-_.\s])??)[-_.\s]+(?:e|ep)(?<absoluteepisode>\d{2,4}(\.\d{1,2})?)(?:[-_.\s]+(?:e|ep)(?<absoluteepisode1>\d{2,4}(\.\d{1,2})?))*[^\r\n]*(?:$|\.)/i,
  ),
  absoluteEpisode(
    'anime-title-episode-absolute',
    /^(?<title>[^\r\n]+?)[-_. ](?:Episode)[-_. ]+(?<absoluteepisode>(?<!\d)\d{2,3}(\.\d{1,2})?(?!\d))(?:[-_. ]+(?<absoluteepisode1>(?<!\d)\d{2,3}(\.\d{1,2})?(?!\d)))*[-_. ]*(?<hash>\[\w{8}\])?(?:$|\.)?/i,
  ),
  seasonPack(
    'spanish-temporada-season-only',
    /^(?<title>[^\r\n]+?)[_. ]-[_. ]Temporada[-_. ]?(?<season>\d{1,2}(?![_. ]?\d))(?:[_. ]|$)+(?<extras>EXTRAS|SUBPACK)?(?!\\)/i,
  ),
  absoluteEpisode(
    'anime-title-absolute-number',
    /^(?:\[(?<subgroup>[^\]\r\n]+)\][-_. ]?)?(?<title>[^\r\n](?:[^\r\n]*?[^-_. \r\n])??)[-_. ]+(?<absoluteepisode>(?<!\d)\d{2,3}(\.\d{1,2})?(?!\d))(?:[-_. ]+(?<absoluteepisode1>(?<!\d)\d{2,3}(\.\d{1,2})?(?!\d)))*[-_. ]*(?<hash>\[\w{8}\])?(?:$|\.)?/i,
  ),
  absoluteEpisode(
    'anime-title-braced-absolute-number',
    /^(?:\[(?<subgroup>[^\]\r\n]+)\][-_. ]?)?(?<title>[^\r\n](?:[^\r\n]*?[a-z\d()[!])??)[^a-z\d()[!]+(?<absoluteepisode>(?<!\d)\d{2,3}(\.\d{1,2})?(?!\d))(?:[^a-z\d()[!]+(?<absoluteepisode1>(?<!\d)\d{2,3}(\.\d{1,2})?(?!\d)))*[-_. ]*(?<hash>\[\w{8}\])?(?:$|\.)?/i,
  ),
  // AniLibria: Series_Title_2_[01]_[AniLibria_TV]. Later than Sonarr has it so a trailing [449]
  // tag doesn't beat an earlier absolute number.
  absoluteEpisode(
    'anime-title-bracketed-absolute',
    /^(?:\[(?<subgroup>[^\]\r\n]+)\][-_. ]?)?(?<title>[^\r\n]+?)[-_. ]\[-?(?<absoluteepisode>(?<!\d)\d{2,3}(\.\d{1,2})?(?!\d|[ip]))(?:-?(?<absoluteepisode1>(?<!\d)\d{2,3}(\.\d{1,2})?(?!\d|[ip])))*\][-_. ]/i,
  ),
  seasonEpisode(
    'extant-multi-episode-numbering',
    /^(?<title>[^\r\n]+?)[-_. ](?<season>0?\d)(?<episode>\d{2})(?<episode1>\d{2})(?!\d)[-_. ]/i,
  ),
  // S1E1, 1x1
  seasonEpisode(
    'single-digit-episode-no-title',
    /^S?(?<season>(?<!\d)(?:\d{1,2}|\d{4})(?!\d))[-_ ]?[ex](?<episode>\d(?!\d))/i,
  ),
  seasonEpisode(
    'three-digit-season-with-title',
    /^(?<title>[^\r\n](?:[^\r\n]*?[a-z\d()[!])??)[^a-z\d()[!]+S?(?<season>(?<!\d)\d{3}(?!\d))(?:[ex]|\W[ex]){1,2}(?<episode>\d{2,3}(?!\d))(?:(?:-(?![ex])|[ex]|\W[ex]|_){1,2}(?<episode1>\d{2,3}(?!\d)))*(?:[-_. ]|$)/i,
  ),
];

// Resolutions and bit depths that simplifyTitle leaves behind, removed so they are not read as
// season or episode numbers. Matches those parts of Sonarr's SimpleTitleRegex.
export const seasonSimpleTitleExp: RegExp =
  /(?:(?:480|540|576|720|1080|1440|2160)[ip]|(?<![a-z\d])[248]k(?![a-z\d])|(?<![a-f\d])(?:8|10)[ -]?(?:b(?![a-z\d])|bits?))\s*?/gi;

export const rejectedPatterns: RegExp[] = [
  /^[0-9a-zA-Z]{32}/i,
  /^[a-z0-9]{24}$/i,
  // NZBGeek hashes, case sensitive since they are close to 101 style episode numbering
  /^[A-Z]{11}\d{3}$/,
  /^[a-z]{12}\d{3}$/,
  /^Backup_\d{5,}S\d{2}-\d{2}$/i,
  /^123$/,
  /^abc$/i,
  /^abc[-_. ]xyz/i,
  /^b00bs$/i,
  /^\d{6}_\d{2}$/,
];
