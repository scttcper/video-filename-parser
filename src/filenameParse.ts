import { type Channels, parseAudioChannels } from './audioChannels.js';
import { type AudioCodec, parseAudioCodec } from './audioCodec.js';
import { isComplete } from './complete.js';
import { type Edition, parseEdition } from './edition.js';
import { parseGroup } from './group.js';
import { type Language, parseLanguageInfo } from './language.js';
import { parseQuality, type QualityModifier, type Revision } from './quality.js';
import type { Resolution } from './resolution.js';
import { parseSeason, type Season } from './season/index.js';
import type { Source } from './source.js';
import { parseTitleAndYear } from './title/index.js';
import { maskTitleWords } from './title/words.js';
import { removeEmpty, replaceLineBreaks } from './utils.js';
import { parseVideoCodec, type VideoCodec } from './videoCodec.js';

type ParsedTvInfo = Omit<Season, 'releaseTitle' | 'seriesTitle'>;

interface BaseParsed {
  title: string;
  year: string | null;
  edition: Edition;
  resolution?: Resolution | undefined;
  sources: Source[];
  videoCodec?: VideoCodec | undefined;
  audioCodec?: AudioCodec | undefined;
  audioChannels?: Channels | undefined;
  modifier?: QualityModifier | undefined;
  group: string | null;
  revision: Revision;
  languages: Language[];
  multi?: boolean | undefined;
  complete?: boolean | undefined;
}

export type ParsedMovie = BaseParsed;
export type ParsedShow = ParsedTvInfo & BaseParsed & { isTv: true };
export type ParsedFilename = ParsedMovie | ParsedShow;

/**
 * @param releaseName release / file name
 * @param isTv
 */
export function filenameParse(releaseName: string, isTv = false): ParsedFilename {
  const name = replaceLineBreaks(releaseName);
  // Compute once and share with sub-parsers to avoid 3 redundant calls
  const titleAndYear = parseTitleAndYear(name);
  const parsedTitle = titleAndYear.title;

  let title: ParsedFilename['title'] = '';
  let year: ParsedFilename['year'] = null;

  if (!isTv) {
    title = titleAndYear.title;
    year = titleAndYear.year;
  }

  const edition = parseEdition(name, parsedTitle);
  const { codec: videoCodec } = parseVideoCodec(name);
  // Cam, Opus and Complete are also title words
  const maskedName = maskTitleWords(name, parsedTitle);
  const { codec: audioCodec } = parseAudioCodec(maskedName);
  const { channels: audioChannels } = parseAudioChannels(maskedName);
  const group = parseGroup(name, parsedTitle);
  const { languages, multi } = parseLanguageInfo(name, parsedTitle);
  const quality = parseQuality(maskedName, videoCodec);
  const complete = isComplete(maskedName);

  const result: BaseParsed = {
    title,
    year,
    resolution: quality.resolution,
    sources: quality.sources,
    videoCodec,
    audioCodec,
    audioChannels,
    modifier: quality.modifier ?? undefined,
    revision: quality.revision,
    group,
    edition,
    languages,
    multi,
    complete,
  };

  if (isTv) {
    const season = parseSeason(name);
    if (season !== null) {
      const seasonResult: ParsedTvInfo = {
        seasons: season.seasons,
        episodeNumbers: season.episodeNumbers,
        ...(season.remainder ? { remainder: season.remainder } : {}),
        airDate: season.airDate,
        fullSeason: season.fullSeason,
        isPartialSeason: season.isPartialSeason,
        isMultiSeason: season.isMultiSeason,
        isSeasonExtra: season.isSeasonExtra,
        isSpecial: season.isSpecial,
        seasonPart: season.seasonPart,
      };

      return {
        ...result,
        title: season.seriesTitle ?? title,
        ...seasonResult,
        isTv: true,
      };
    }
  }

  // No season or episode found, the plain title and year are still useful
  return removeEmpty({ ...result, title: titleAndYear.title, year: titleAndYear.year });
}
