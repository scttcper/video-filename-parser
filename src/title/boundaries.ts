import { findAudioChannels } from '../audioChannels.js';
import { findAudioCodec } from '../audioCodec.js';
import { getLanguageAliasTokens, Language } from '../language.js';
import { findFirstResolutionIndex } from '../resolution.js';
import { findVideoCodec } from '../videoCodec.js';

import { articleOnlyExp } from './cleanup.js';

interface TitleBoundaryParser {
  name: string;
  // Where the token starts. Not the token itself, its text can also be inside a title word: the DD
  // of DD.5.1 in Wedding
  find: (title: string) => number | undefined;
}

const titleBoundaryParsers: TitleBoundaryParser[] = [
  { name: 'resolution', find: findFirstResolutionIndex },
  { name: 'audio-codec', find: title => findAudioCodec(title)?.index },
  { name: 'audio-channels', find: title => findAudioChannels(title)?.index },
  { name: 'video-codec', find: title => findVideoCodec(title)?.index },
];

// Scene tags that end a title with no year, or an episode title. Case-sensitive so title words
// like "The Complete Guide" or "Get Real" don't end the title, scene names spell these upper case
// or iNTERNAL style.
export const sceneReleaseTagExp: RegExp =
  /[-_. ](?:MULTi|MULTI|DUAL|HDR|HDR10|HDR10Plus|DV|HLG|COMPLETE|PROPER|REAL|REPACK\d?|RERIP\d?|READ[-_. ]NFO|iNTERNAL|INTERNAL|DiRFiX|DIRFIX|NFOFiX|NFOFIX|SUBBED|ANiME|ANIME|D\d{2,3})(?=[-_. ]|$)/;
// The tags below need a dot, underscore or space before them. Joined by a hyphen they are part of
// the name (Boys.Dont.Cry-WS-DVDRiP-SPHiSO) and the group parser needs them. No DL, it would split
// a dotted WEB.DL and leave WEB in the title.
const releaseTagExp =
  /[._ ](?:DUBBED|WS|FS|UNCUT|UNRATED|STV|LD|XXX|D(?:olby|OLBY)[._ ]V(?:ision|ISION)|DOC|DOCU|DOKU|READNFO|[A-Za-z]{2,7}SUB(?:S|BED)?)(?=[-_. ]|$)/;
// Also a title word, only a tag once the name has lower case: THE.DARJEELING.LIMITED.1080p
const limitedTagExp = /[._ ]LIMITED(?=[-_. ]|$)/g;
// Sources aren't title words, so any case. Gota.Kanal.3.Bakom.Kulisserna.SWEDiSH.PDTV.XViD. A
// dotted DVD.SCREENER or WEB.SCREENER is one tag, so DVD or WEB doesn't stay in the title. Cam is
// a word (Court Cam) but right in front of a codec it is the source: Movie.Title.cam.XviD. The
// codec list matches camBeforeCodecExp in cleanup.ts.
const sourceTagExp =
  /[._ ](?:PDTV|[SH]D[._ ]?TV|HDTVRip|DSR|DSRip|TVRip|SATRip|DVBRip|DVB|DTVRip|DTV|DVTV|VHSRip|DVDRip|DVDR|DVD[59]|DVDSCR|(?:(?:DVD|WEB)[._ ]?)?SCREENER|SVCD|VCD|BDRip|BRRip|HDRip|CAM(?=[-._ ](?:XviD|DivX|[xh][._ ]?26[45]|HEVC|AVC|AAC|E?-?AC-?3|DDP?[._ ]?\d|DTS|MP3|FLAC)(?:[-_. ]|$)))(?=[-_. ]|$)/i;
// Short source tags that are also words (My.Pal.Joey, a web cam), only upper case. WEB only in front
// of a codec, like CAM above. The codec list matches webBeforeCodecExp in cleanup.ts.
export const upperCaseSourceTagExp: RegExp =
  /[._ ](?:PAL|NTSC|SECAM|TS|TC|CAM|R5|SCREENER|WEB(?=[-._ ](?:[xXhH][._ ]?26[45]|HEVC|AVC|AV1|VP9|AAC|E?AC-?3|DD(?:PA?|\+)?[._ ]?\d|OPUS|FLAC)))(?=[-_. ]|$)/;
const tokenEndExp = /[-_. ]|$/;
// Source tags that are never a title word, unlike Screener or Cam: A.PDTV.XviD is "A"
const technicalSourceTagExp = new RegExp(
  String.raw`^(?![._ ](?:SCREENER|CAM)(?:[-_. ]|$))${sourceTagExp.source}`,
  'i',
);
const lowerCaseLetterExp = /\p{Ll}/u;

// The first match with a lower case letter somewhere before it
function searchAfterLowerCase(title: string, exp: RegExp): number {
  const firstLowerCase = title.search(lowerCaseLetterExp);
  if (firstLowerCase === -1) {
    return -1;
  }
  exp.lastIndex = firstLowerCase + 1;
  return exp.exec(title)?.index ?? -1;
}

// Built on first use, language.ts imports the title parser so Language isn't set at load time
let trailingLanguageExp: RegExp | undefined;
const capitalizedWordExp = /^\p{Lu}\p{Ll}+$/u;
let languageNames: ReadonlySet<string> | undefined;

function isReleaseLanguageSpelling(word: string, titleBefore: string): boolean {
  languageNames ??= new Set(Object.values(Language).map(name => name.toLowerCase()));
  if (languageNames.has(word.toLowerCase())) {
    return !capitalizedWordExp.test(word);
  }
  // Upper case codes are words in an upper case name too, FIRE.AND.ICE.1080p
  return word === word.toUpperCase() && lowerCaseLetterExp.test(titleBefore);
}

export function getFirstTitleBoundaryPosition(title: string): number | null {
  const positions = titleBoundaryParsers.map(({ find }) => find(title) ?? -1);
  const wordTagPositions = [
    title.search(sceneReleaseTagExp),
    title.search(releaseTagExp),
    title.search(sourceTagExp),
    title.search(upperCaseSourceTagExp),
    searchAfterLowerCase(title, limitedTagExp),
  ];
  const validPositions = [...positions, ...wordTagPositions].filter(position => position > 0);
  if (validPositions.length === 0) {
    return null;
  }

  // A tag that is also a word never leaves a lone article as the title: The Screener. That word
  // is part of the title, so blank it out and look for the next tag: The.Screener.Gets.Away.PDTV
  const firstPosition = Math.min(...validPositions);
  if (
    wordTagPositions.includes(firstPosition) &&
    !positions.includes(firstPosition) &&
    !technicalSourceTagExp.test(title.slice(firstPosition)) &&
    articleOnlyExp.test(title.slice(0, firstPosition))
  ) {
    const wordStart = firstPosition + 1;
    const wordEnd = wordStart + title.slice(wordStart).search(tokenEndExp);
    return wordEnd > wordStart
      ? getFirstTitleBoundaryPosition(
          title.slice(0, wordStart) + 'x'.repeat(wordEnd - wordStart) + title.slice(wordEnd),
        )
      : null;
  }

  // A language word right before the first release tag is the release language, not the title:
  // Snoopy.Presenta.Natale.Con.Snoopy.iTALiAN.MULTi.2160p. Only scene spellings (FRENCH, iTALiAN)
  // count, a capitalized word is the title: Get.Him.To.The.Greek.1080p. Language codes count when
  // upper case, The.Negotiator.HUN.ENG.DVDRip, since lower case ones are words (dan, ice, lat).
  let position = firstPosition;
  trailingLanguageExp ??= new RegExp(
    String.raw`[-_. ](?<marker>(?:TRUE[-_. ]?)?(?<language>${[
      ...Object.values(Language),
      ...[...getLanguageAliasTokens()].filter(alias => /^[a-z]{3,}$/.test(alias)),
    ].join('|')}))[-_. ]*$`,
    'i',
  );
  // Stacked tags like HUN.ENG come off one at a time, a few at most so long names stay fast
  for (let stripped = 0; stripped < 4; stripped++) {
    const languageMatch = trailingLanguageExp.exec(title.slice(0, position));
    const language = languageMatch?.groups?.language;
    if (
      !languageMatch ||
      !language ||
      languageMatch.index === 0 ||
      !isReleaseLanguageSpelling(language, title.slice(0, languageMatch.index))
    ) {
      break;
    }
    position = languageMatch.index;
  }

  return position;
}
