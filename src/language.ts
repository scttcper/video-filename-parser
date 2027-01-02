import { findFirstResolutionIndex } from './resolution.js';
import { getFirstTitleBoundaryPosition } from './title/boundaries.js';
import { parseTitleAndYear } from './title/index.js';
export enum Language {
  English = 'English',
  French = 'French',
  Spanish = 'Spanish',
  German = 'German',
  Italian = 'Italian',
  Danish = 'Danish',
  Dutch = 'Dutch',
  Japanese = 'Japanese',
  Cantonese = 'Cantonese',
  Mandarin = 'Mandarin',
  Russian = 'Russian',
  Polish = 'Polish',
  Vietnamese = 'Vietnamese',
  Nordic = 'Nordic',
  Swedish = 'Swedish',
  Norwegian = 'Norwegian',
  Finnish = 'Finnish',
  Turkish = 'Turkish',
  Portuguese = 'Portuguese',
  Flemish = 'Flemish',
  Greek = 'Greek',
  Korean = 'Korean',
  Hungarian = 'Hungarian',
  Persian = 'Persian',
  Bengali = 'Bengali',
  Bulgarian = 'Bulgarian',
  Brazilian = 'Brazilian',
  Hebrew = 'Hebrew',
  Czech = 'Czech',
  Ukrainian = 'Ukrainian',
  Catalan = 'Catalan',
  Chinese = 'Chinese',
  Thai = 'Thai',
  Hindi = 'Hindi',
  Tamil = 'Tamil',
  Telugu = 'Telugu',
  Malayalam = 'Malayalam',
  Kannada = 'Kannada',
  Arabic = 'Arabic',
  Estonian = 'Estonian',
  Icelandic = 'Icelandic',
  Latvian = 'Latvian',
  Lithuanian = 'Lithuanian',
  Romanian = 'Romanian',
  Slovak = 'Slovak',
  Serbian = 'Serbian',
  Slovenian = 'Slovenian',
  Croatian = 'Croatian',
  Indonesian = 'Indonesian',
  Filipino = 'Filipino',
}

const languageAliasRules: Array<{ language: Language; aliases: string[] }> = [
  { language: Language.English, aliases: ['english', 'eng', 'en', 'ing'] },
  { language: Language.Spanish, aliases: ['spanish', 'spa', 'esp', 'castellano'] },
  { language: Language.Danish, aliases: ['dk', 'dan', 'danish'] },
  { language: Language.Japanese, aliases: ['japanese', 'jap', 'jpn'] },
  { language: Language.Cantonese, aliases: ['cantonese'] },
  { language: Language.Mandarin, aliases: ['mandarin'] },
  { language: Language.Korean, aliases: ['korean', 'kor'] },
  { language: Language.Vietnamese, aliases: ['vietnamese', 'vie'] },
  { language: Language.Swedish, aliases: ['se', 'swe', 'swedish'] },
  { language: Language.Finnish, aliases: ['fi', 'fin', 'finnish'] },
  { language: Language.Turkish, aliases: ['turkish', 'tur'] },
  { language: Language.Portuguese, aliases: ['portuguese'] },
  { language: Language.Hebrew, aliases: ['heb', 'hebrew', 'hebdub', 'hebdubbed'] },
  { language: Language.Czech, aliases: ['cz', 'cze', 'ces', 'czech'] },
  { language: Language.Ukrainian, aliases: ['ukr', 'ukrainian'] },
  { language: Language.Catalan, aliases: ['catalan', 'catala', 'català', 'catalán'] },
  { language: Language.Estonian, aliases: ['est', 'estonian'] },
  { language: Language.Icelandic, aliases: ['ice', 'icelandic'] },
  { language: Language.Chinese, aliases: ['chi', 'chinese'] },
  { language: Language.Thai, aliases: ['thai', 'tha'] },
  { language: Language.Italian, aliases: ['ita', 'italian'] },
  {
    language: Language.German,
    aliases: ['german', 'swissgerman', 'ger', 'deu', 'deutsch', 'videomann'],
  },
  { language: Language.Flemish, aliases: ['flemish'] },
  { language: Language.Greek, aliases: ['gre', 'ell', 'greek'] },
  {
    language: Language.French,
    aliases: [
      'fr',
      'fre',
      'fra',
      'french',
      'vf',
      'vfi',
      'vostfr',
      'vo',
      'vff',
      'vfq',
      'vf2',
      'truefrench',
      'subfrench',
    ],
  },
  { language: Language.Russian, aliases: ['rus', 'ru', 'russian'] },
  { language: Language.Norwegian, aliases: ['nor', 'norwegian'] },
  { language: Language.Hungarian, aliases: ['hun', 'hundub', 'hungarian'] },
  {
    language: Language.Polish,
    aliases: ['pl', 'pol', 'pldub', 'dubpl', 'pllek', 'lekpl', 'polish'],
  },
  { language: Language.Dutch, aliases: ['nl', 'nld', 'dut', 'dutch'] },
  { language: Language.Hindi, aliases: ['hin', 'hindi'] },
  { language: Language.Tamil, aliases: ['tam', 'tamil'] },
  { language: Language.Telugu, aliases: ['tel', 'telugu'] },
  { language: Language.Malayalam, aliases: ['malayalam'] },
  { language: Language.Kannada, aliases: ['kannada'] },
  { language: Language.Arabic, aliases: ['ara', 'arabic'] },
  { language: Language.Latvian, aliases: ['latvian', 'lv', 'lat', 'lav'] },
  { language: Language.Lithuanian, aliases: ['lit', 'lithuanian'] },
  { language: Language.Romanian, aliases: ['ro', 'ron', 'rum', 'romanian', 'rodubbed'] },
  { language: Language.Slovak, aliases: ['sk', 'slk', 'slovak'] },
  { language: Language.Brazilian, aliases: ['brazilian', 'dublado'] },
  { language: Language.Persian, aliases: ['persian'] },
  { language: Language.Bengali, aliases: ['bengali'] },
  { language: Language.Bulgarian, aliases: ['bul', 'bulgarian', 'bgaudio'] },
  { language: Language.Serbian, aliases: ['srp', 'serbian'] },
  { language: Language.Slovenian, aliases: ['slv', 'slovenian', 'slovene'] },
  { language: Language.Croatian, aliases: ['hrv', 'croatian'] },
  { language: Language.Indonesian, aliases: ['indonesian'] },
  { language: Language.Filipino, aliases: ['filipino', 'tagalog'] },
  { language: Language.Nordic, aliases: ['nordic', 'nordicsubs'] },
];

// Codes that are only a language when written in upper case, or markers that aren't single tokens.
// The SUB and DTS exclusions match any case (Sub.DE, dts.ES) since only the code itself is cased.
// Matched against the release title with the series/movie title cut out.
const languageExpRules: Array<{ language: Language; exp: RegExp }> = [
  { language: Language.Norwegian, exp: /\bNO\b/ },
  { language: Language.Bulgarian, exp: /(?<![Ss][Uu][Bb][\W_])\bBG\b(?![\W_][Ss][Uu][Bb])/ },
  { language: Language.German, exp: /(?<![Ss][Uu][Bb][\W_])\bDE\b(?![\W_][Ss][Uu][Bb])/ },
  {
    language: Language.Spanish,
    exp: /(?<![Ss][Uu][Bb][\W_])(?<![Dd][Tt][Ss][._ -])\bES\b(?![\W_][Ss][Uu][Bb])/,
  },
  { language: Language.Catalan, exp: /[-,. ]cat[. ](?:DD|subs)/i },
  { language: Language.Portuguese, exp: /[_. ]por[_. ]/i },
  { language: Language.Ukrainian, exp: /\b\d+x?ukr\b/i },
];

// Markers that can't be part of a title, matched against the whole release title
const languageMarkerRules: Array<{ language: Language; exp: RegExp }> = [
  { language: Language.Chinese, exp: /\[(?:CH[ST]|BIG5|GB)\]|简|繁|字幕|国语音轨/ },
  { language: Language.Japanese, exp: /\(JA\)/ },
  { language: Language.Brazilian, exp: /\bpt-BR\b/i },
];

const tokenExp = /[\p{L}\p{N}]+/gu;
const multiTokens = new Set(['multi', 'dual', 'dl']);
// Codes that are also words or names. At the end of an episode title they are only the language in
// upper case: Captain.Ron and Bottle.of.Rum are titles, Episode.Title.FIN is Finnish.
const wordLanguageCodes = new Set(['ara', 'est', 'fin', 'lit', 'nor', 'ron', 'rum']);
const languageAliasTokens = new Set(languageAliasRules.flatMap(({ aliases }) => aliases));

/** Lower case language names and codes the parser recognizes, like `kor` or `hun` */
export function getLanguageAliasTokens(): ReadonlySet<string> {
  return languageAliasTokens;
}
const languageOrMultiExp = new RegExp(
  String.raw`(?<![\p{L}\p{N}])(?:${[...languageAliasTokens, ...multiTokens].join('|')})(?![\p{L}\p{N}])`,
  'iu',
);
// Season/episode tokens end a series title, anything after them is the episode title or release info
const seasonEpisodeTokenExp = /^(?:s\d{1,4}(?:e\d{1,4})*|\d{1,2}x\d{1,3}|e\d{1,4})$/;
const episodeTagWordExp = /^(?:Opus|Stereo|Mono|Screener)$/;
const germanMultiLanguageExp = /\bML\b/i;
// Tags the title parser doesn't end a title at, some are words too (Web, Dubbed). Ending an
// episode title early only means a language word after it counts, as it would without a title.
// Rips and SD/HD tags list their sources, Road.Trip or The.Strip are episode titles.
const looseReleaseTagExp =
  /[-_. ([](?:WEB(?:[-_. ]?DL|Mux)?|(?:WEB|HD|BD|UHDBD|BR|DVD|HDTV|TV|SAT|DVB|DTV|DS|VHS|CAM|HDTS|TS|PPV)[-_. ]?Rip|(?:Amazon|iTunes|Netflix|Maxdome|Disney|HBOMax|Web)U?[HS]D|M?Blu[-_. ]?Ray|(?:BD|UHD)?Remux|UHD|AMZN|NF|DSNP|DSNY|ATVP|HMAX|PCOK|PMTP|HULU|Dub(?:bed)?|Sub(?:bed|s)?|Synced|Audio|E?AC3D?|DDP?\d*|DTS|AAC)(?=[-_. )\]]|$)/i;

interface Token {
  text: string;
  start: number;
  end: number;
}

/** A run of tokens, `from`/`to` index the tokens and `start`/`end` the release title */
interface TokenSpan {
  from: number;
  to: number;
  start: number;
  end: number;
}

export function parseLanguage(title: string, parsedTitle?: string): Language[] {
  return parseLanguageInfo(title, parsedTitle).languages;
}

export function parseLanguageInfo(
  title: string,
  parsedTitle?: string,
): { languages: Language[]; multi?: boolean | undefined } {
  if (!languageOrMultiExp.test(title) && !hasLanguageExp(title)) {
    return { languages: [Language.English] };
  }

  const allTitleTokens = tokenize(title);
  const multi = hasMultiLanguageToken(allTitleTokens) || undefined;

  if (
    !multi &&
    !allTitleTokens.some(({ text }) => languageAliasTokens.has(text)) &&
    !hasLanguageExp(title)
  ) {
    return { languages: [Language.English] };
  }

  parsedTitle ??= parseTitleAndYear(title).title;
  const titleSpans = findTitleSpans(title, parsedTitle, allTitleTokens);
  const titleTokens = allTitleTokens.filter(
    (_, index) => !titleSpans.some(({ from, to }) => index >= from && index < to),
  );
  let releaseInfo = title;
  for (const { start, end } of titleSpans.toSorted((a, b) => b.start - a.start)) {
    releaseInfo = releaseInfo.slice(0, start) + releaseInfo.slice(end);
  }

  const titleTokenSet = new Set(titleTokens.map(({ text }) => text));
  const languages = [
    ...languageAliasRules
      .filter(({ aliases }) => aliases.some(alias => titleTokenSet.has(alias)))
      .map(({ language }) => language),
    ...languageExpRules.filter(({ exp }) => exp.test(releaseInfo)).map(({ language }) => language),
    ...languageMarkerRules.filter(({ exp }) => exp.test(title)).map(({ language }) => language),
  ];

  if (hasMultiLanguageToken(titleTokens)) {
    languages.push(Language.English);
  }

  // German ML releases also carry the original (usually English) audio
  if (
    languages.length === 1 &&
    languages[0] === Language.German &&
    germanMultiLanguageExp.test(releaseInfo)
  ) {
    languages.push(Language.English);
  }

  if (languages.length === 0) {
    languages.push(Language.English);
  }

  return { languages: [...new Set(languages)], multi };
}

function hasLanguageExp(title: string): boolean {
  return (
    languageExpRules.some(({ exp }) => exp.test(title)) ||
    languageMarkerRules.some(({ exp }) => exp.test(title))
  );
}

function tokenize(title: string): Token[] {
  return Array.from(title.matchAll(tokenExp), match => ({
    text: match[0].toLowerCase(),
    start: match.index,
    end: match.index + match[0].length,
  }));
}

/** The parts of a release title that are the series or movie title and the episode title */
export function findTitleSpans(
  title: string,
  parsedTitle: string,
  tokens: Token[] = tokenize(title),
): TokenSpan[] {
  return [
    findParsedTitleSpan(tokens, tokenize(parsedTitle)),
    findEpisodeTitleSpan(tokens, title),
  ].filter(span => span !== undefined);
}

/**
 * Finds the parsed title inside the release title tokens. A series title stops at the first
 * season/episode token, the episode title after it is found by findEpisodeTitleSpan.
 */
function findParsedTitleSpan(
  titleTokens: Token[],
  parsedTitleTokens: Token[],
): TokenSpan | undefined {
  const seasonIndex = parsedTitleTokens.findIndex(({ text }) => seasonEpisodeTokenExp.test(text));
  const sequence = (
    seasonIndex === -1 ? parsedTitleTokens : parsedTitleTokens.slice(0, seasonIndex)
  ).map(({ text }) => text);
  if (sequence.length === 0 || sequence.length > titleTokens.length) {
    return undefined;
  }

  const from = titleTokens.findIndex((_, index) =>
    sequence.every((text, offset) => titleTokens[index + offset]?.text === text),
  );
  if (from === -1) {
    return undefined;
  }

  const to = from + sequence.length;
  return { from, to, start: titleTokens[from]!.start, end: titleTokens[to - 1]!.end };
}

/**
 * Finds the episode title, the words between the episode token and the first release tag. The
 * release language sits right in front of the tags, so trailing language words are left out of
 * the span: The.Italian.Bob.1080p is an episode title, Ausgebacken.German.720p is in German.
 */
function findEpisodeTitleSpan(tokens: Token[], title: string): TokenSpan | undefined {
  const from = tokens.findIndex(({ text }) => seasonEpisodeTokenExp.test(text)) + 1;
  if (from === 0) {
    return undefined;
  }

  const episodeEnd = tokens[from - 1]!.end;
  const looseTag = title.slice(episodeEnd).search(looseReleaseTagExp);
  const firstTag = Math.min(
    getFirstTitleBoundaryPosition(title) ?? title.length,
    looseTag === -1 ? title.length : episodeEnd + looseTag,
  );
  let to = tokens.findLastIndex(({ end }) => end <= firstTag) + 1;
  // In Mr.Hollands.Opus.1080p the title ends at the resolution. A real
  // audio tag after the resolution stays outside the episode title.
  const tag = tokens[to];
  const next = tokens[to + 1];
  if (
    to >= from &&
    tag &&
    episodeTagWordExp.test(title.slice(tag.start, tag.end)) &&
    next &&
    /^[-_. ]+$/.test(title.slice(tag.end, next.start)) &&
    next.start === findFirstResolutionIndex(title)
  ) {
    to++;
  }
  while (to > from && isLanguageTag(tokens[to - 1]!, title)) {
    to--;
  }

  return to > from ? { from, to, start: tokens[from]!.start, end: tokens[to - 1]!.end } : undefined;
}

function isLanguageTag({ text, start, end }: Token, title: string): boolean {
  if (wordLanguageCodes.has(text)) {
    return title.slice(start, end) === text.toUpperCase();
  }

  if (languageAliasTokens.has(text) || multiTokens.has(text)) {
    return true;
  }

  // The codes and markers of languageExpRules (NO, POR, cat.DD), matched where the token sits
  const context = title.slice(Math.max(start - 1, 0), end + 6);
  return languageExpRules.some(({ exp }) => {
    const match = exp.exec(context);
    return match !== null && match.index <= 1;
  });
}

function hasMultiLanguageToken(tokens: Token[]): boolean {
  return tokens.some(
    ({ text }, index) =>
      multiTokens.has(text) && !(text === 'dl' && tokens[index - 1]?.text === 'web'),
  );
}

export function isMulti(title: string): boolean | undefined {
  return hasMultiLanguageToken(tokenize(title)) || undefined;
}
