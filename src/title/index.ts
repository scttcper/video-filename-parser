import { removeFileExtension } from '../extensions.js';
import { replaceLineBreaks } from '../utils.js';
import { hasWebsitePrefix } from '../website.js';

import { getFirstTitleBoundaryPosition } from './boundaries.js';
import { releaseTitleCleaner, simplifyTitle } from './cleanup.js';
import { movieTitleYearPatterns, releaseGroupSuffixExp } from './patterns.js';
import type { TitleAndYear, TitleYearPattern } from './types.js';

const commonReleaseTitleYearExp =
  /^(?<title>(?![([])[^\r\n]+?)[-_. ](?<year>(?:1[89]|20)\d{2})(?=[-_. ](?:2160p|1080p|720p|576p|540p|480p|UHD|Blu-?Ray|Bluray|WEB[-_. ]?DL|WEBRip|HDRip|HDTV|DVDRip|BDRip|BRRip)\b)/i;

// German and TrueFrench tracker names put the language, sometimes with DL or AC3, right before the
// year: Wolfgirl.German.2001.DVDRiP, Der.Film.German.DL.2011.1080p. Not The.Good.German.2006
const trackerLanguageSuffixExp =
  /(?<![-_. ])(?<!(?:^|[-_. ])(?:Good|The))[-_. ]+(?:German|TrueFrench)(?:[-_. ]+(?:[DM]L|LD|MD|AC3|DTS|DD|AAC|Dubbed|Synced|Subbed|SUBFIX|UNCUT|UNRATED|EXTENDED|THEATRICAL|REMASTERED|DOKU|DOCU|iNTERNAL))*$/i;

// Leading [REQ], [Group] or tracker tags, from Radarr's RequestInfoRegex
const requestInfoPrefixExp = /^(?:\[[^\]\r\n]+\][-_. ]*)+/;
const akaExp = /(?<! ) +A\.K\.A\. +/gi;
// Brackets left empty once quality tokens are stripped: Movie Name [1080p] -> Movie Name []
const emptyBracketsExp = /(?<![-_. ])[-_. ]*(?:\[[-_. ]*\]|\([-_. ]*\))/g;
// Folder names with the year first: (1995) Movie Name
const yearFirstFolderExp = /^[([](?<year>(?:19|20)\d{2})[)\]][-_. ]+(?<title>[^\r\n]+)$/;
const yearExp = /^\d{4}$/;
const titleWordExp = /\p{L}/u;
// Find the last CRC once. Otherwise each possible version or bracket searches the whole suffix.
const beforeAnimeHashExp = /^(\[.*)\[\w{8}\](?:$|\.)/;
const openBracketExp = /(?<![-_. ])[-_. ]*[[(]/;
// Where a title without a year runs into its first [tag]. Separators in front of it are cut too,
// from the first one that follows a separator when the run itself starts after a bracket.
const firstTagExp = /(?:(?<=[^-_.\s[\]])|(?<=(?<![-_. ]) *[-_.]))[-_. ]*\[/;

export function parseTitleAndYear(name: string): TitleAndYear {
  const title = replaceLineBreaks(name);
  const commonRelease = parseCommonReleaseTitleYear(title);
  if (commonRelease !== null) {
    return commonRelease;
  }

  const simpleTitle = simplifyTitle(title);

  // Removing the group from the end could be trouble if a title is "title-year"
  const grouplessTitle = simpleTitle.replace(releaseGroupSuffixExp, '');
  const beforeHash = beforeAnimeHashExp.exec(grouplessTitle)?.[1];

  for (const pattern of movieTitleYearPatterns) {
    const input = pattern.beforeHash ? beforeHash : grouplessTitle;
    if (input === undefined) {
      continue;
    }
    const result = parseTitleYearPattern(pattern, input, title);
    if (result !== null) {
      return result;
    }
  }

  // Folder names have no release group, a trailing hyphen is part of the title (Spider-Man)
  const folder = yearFirstFolderExp.exec(removeFileExtension(simpleTitle));
  if (folder?.groups) {
    const folderTitle = cleanMovieTitle(folder.groups.title ?? '');
    if (folderTitle) {
      return { title: folderTitle, year: folder.groups.year ?? null };
    }
  }

  const firstPosition = getFirstTitleBoundaryPosition(title);
  if (firstPosition !== null) {
    return {
      title: cleanMovieTitle(removeUnclosedBracket(title.slice(0, firstPosition))) ?? '',
      year: null,
    };
  }

  const bareTitle = removeRequestInfo(removeFileExtension(title.trim()).trim());
  const tagIndex = bareTitle.search(firstTagExp);
  const untaggedTitle = tagIndex > 0 ? bareTitle.slice(0, tagIndex) : bareTitle;
  return { title: cleanMovieTitle(untaggedTitle) || bareTitle, year: null };
}

// A bracket left open when a title is cut at its first quality token: Movie Name [1080p
function removeUnclosedBracket(title: string): string {
  const start = Math.max(title.lastIndexOf(']'), title.lastIndexOf(')')) + 1;
  const index = title.slice(start).search(openBracketExp);
  return index === -1 ? title : title.slice(0, start + index);
}

function cleanMovieTitle(title: string): string | null {
  return releaseTitleCleaner(
    removeRequestInfo(title).replaceAll(emptyBracketsExp, ' ').trim().replaceAll(akaExp, ' AKA '),
  );
}

// Drops leading [REQ]/[Group] tags, unless the bracket is the title itself like [REC] or [REC] 2
function removeRequestInfo(title: string): string {
  const withoutRequestInfo = title.replace(requestInfoPrefixExp, '');
  return titleWordExp.test(withoutRequestInfo) ? withoutRequestInfo : title;
}

function parseCommonReleaseTitleYear(title: string): TitleAndYear | null {
  if (hasWebsitePrefix(title)) {
    return null;
  }

  const match = commonReleaseTitleYearExp.exec(title);
  if (!match?.groups) {
    return null;
  }

  const cleanTitle = cleanMovieTitle(
    (match.groups.title ?? '').replace(trackerLanguageSuffixExp, ''),
  );
  if (cleanTitle === null) {
    return null;
  }

  return {
    title: cleanTitle,
    year: match.groups.year ?? null,
  };
}

function parseTitleYearPattern(
  pattern: TitleYearPattern,
  title: string,
  releaseTitle: string,
): TitleAndYear | null {
  if (pattern.guard && !pattern.guard.test(title)) {
    return null;
  }

  const match = pattern.regex.exec(title);
  if (!match?.groups || (pattern.accept && !pattern.accept(match, releaseTitle))) {
    return null;
  }

  const cleanTitle = cleanMovieTitle(match.groups.title ?? '');
  // A [SubGroup] prefix that leaves no title words was the title itself: [REC] 2 (2009)
  if (cleanTitle === null || (match.groups.subgroup && !titleWordExp.test(cleanTitle))) {
    return null;
  }

  const year = match.groups.year ?? '';
  return {
    title: cleanTitle,
    year: yearExp.test(year) ? year : null,
  };
}
