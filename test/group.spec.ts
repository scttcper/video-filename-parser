import { expect, it } from 'vitest';

import { parseGroup } from '../src/index.js';

const cases: Array<[string, string | null]> = [
  ['Movie.2021.1080p.BluRay.VC-1-GRP', 'GRP'],
  ['Movie.2021.1080p.BluRay.MPEG-2.DD.5.1-GRP', 'GRP'],
  ['Movie.2021.1080p.BluRay.DTS-HDMA5.1-GRP', 'GRP'],
  ['Movie.2021.1080p.WEB-DL.E-AC-3.5.1-GRP', 'GRP'],
  ['Movie.2021.1080p.BluRay.Dual-Audio.AAC-GRP', 'GRP'],
  ['Movie.2020.3D.Half-SBS.1080p-GRP', 'GRP'],
  ['Movie.2020.3D.H-OU.1080p-GRP', 'GRP'],
  ['Whats.Eating.Gilbert.Grape.1993.720p.BluRay.x264-SiNNERS.mkv', 'SiNNERS'],
  ['Up.REPACK.720p.Bluray.x264-CBGB', 'CBGB'],
  ['Avengers Infinity War 2018 NEW PROPER 720p HD-CAM X264 HQ-LPG', 'LPG'],
  ['Surfing.Antarctica.2018.1080p.WEB.H264-13', '13'],
  ['Jarek.2025.CZECH.1080p.WEB.H264-SDTV', 'SDTV'],
  ['The.Daily.Show.2026.11.16.Adam.Ad-Rock.Horovitz.1080p.WEB.h264-EDITH', 'EDITH'],
  ['Formula1.2026.Las.Vegas.Grand.Prix.Weekend.Warm-Up.1080p.WEB.h264-BILLIE', 'BILLIE'],
  ['CHL.2026.11.18.Fribourg-Gotteron.vs.Geneve-Servette.720p.WEB.h264-ViCEROYS', 'ViCEROYS'],
  ['Some.Movie.2020.1080p.WEB.x264-GRP-postbot', 'GRP'],
  ['Some.Movie.2020.1080p.WEB.x264-GRP-RakuvArrow-1-Pre', 'GRP'],
  ['The.Daily.Show.2026.11.16.Adam.Ad-Rock.Horovitz.1080p.WEB.h264-EDITH [rarbg]', 'EDITH'],
  ['Surfing.Antarctica.2018.1080p.WEB.H264-13 [rarbg]', '13'],
  ['Castle.2009.S01E14.English.HDTV.XviD-LOL', 'LOL'],
  ['Castle 2009 S01E14 English HDTV XviD LOL', null],
  ['Acropolis Now S05 EXTRAS DVDRip XviD RUNNER', null],
  ['Punky.Brewster.S01.EXTRAS.DVDRip.XviD-RUNNER', 'RUNNER'],
  ['2020.NZ.2011.12.02.PDTV.XviD-C4TV', 'C4TV'],
  ['The.Office.S03E115.DVDRip.XviD-OSiTV', 'OSiTV'],
  ['The Office - S01E01 - Pilot [HTDV-480p]', null],
  ['The Office - S01E01 - Pilot [HTDV-720p]', null],
  ['The Office - S01E01 - Pilot [HTDV-1080p]', null],
  ['The.Walking.Dead.S04E13.720p.WEB-DL.AAC2.0.H.264-Cyphanix', 'Cyphanix'],
  ['Arrow.S02E01.720p.WEB-DL.DD5.1.H.264.mkv', null],
  ['Series Title S01E01 Episode Title', null],
  ['Real Time with Bill Maher S12E17 May 23, 2014.mp4', null],
  ['Reizen Waes - S01E08 - Transistri\u00EB, Zuid-Osseti\u00EB en Abchazi\u00EB SDTV.avi', null],
  ['Simpsons 10x11 - Wild Barts Cant Be Broken [rl].avi', null],
  ['[ www.Torrenting.com ] - Revenge.S03E14.720p.HDTV.X264-DIMENSION', 'DIMENSION'],
  ['www.Torrenting.com - Revenge.S03E14.720p.HDTV.X264-DIMENSION', 'DIMENSION'],
  ['1337x.to - Revenge.S03E14.720p.HDTV.X264-DIMENSION', 'DIMENSION'],
  ['Seed S02E09 HDTV x264-2HD [eztv]-[rarbg.com]', '2HD'],
  ['Revenge.S03E14.720p.HDTV.X264-DIMENSION [publichd]', 'DIMENSION'],
  ['Revenge.S03E14.720p.HDTV.X264-DIMENSION [example.co.uk]', 'DIMENSION'],
  ['Movie.2020.1080p.BluRay.x264-YTS.AG', 'YTS.AG'],
  ['7s-atlantis-s02e01-720p.mkv', null],
  ['The.Middle.720p.HEVC.x265-MeGusta-Pre', 'MeGusta'],
  ['Haunted.Hayride.2018.720p.WEBRip.DDP5.1.x264-NTb-postbot', 'NTb'],
  ['Haunted.Hayride.2018.720p.WEBRip.DDP5.1.x264-NTb-xpost', 'NTb'],
  ['Men.in.Black.International.2019.BluRay.1080p.AVC.DTS-HD.MA5.1-CHDBits-RakuvArrow', 'CHDBits'],
  ['Aladdin.2019.1080p.BluRay.x264-SPARKS-WhiteRev', 'SPARKS'],
  ['Elvis.Presley.The.Searcher.2018.1080p.BluRay.x264-HANDJOB-BUYMORE', 'HANDJOB'],
  ['Kill.Bill.Vol.2.2004.1080p.BluRay.DTS.x264-CyTSuNee-AsRequested', 'CyTSuNee'],
  [
    'The.Good.Doctor.S02E17.Breakdown.1080p.AMZN.WEB-DL.DDP5.1.H.264-SiGMA-AlternativeToRequested',
    'SiGMA',
  ],
  ['Mandy.2018.NORDiC.1080p.BluRay.x264-EGEN-GEROV', 'EGEN'],
  ['TheEqualizer.2.2018.1080p.BluRay.DTS.X264-CMRG-Z0iDS3N', 'CMRG'],
  ['Ghosthouse.1988.720p.BluRay.x264-SADPANDA-Chamele0n', 'SADPANDA'],
  ['The.Walking.Dead.S08E08.1080p.BluRay.x264-ROVERS-4P', 'ROVERS'],
  ['Stranger.Things.S01E02.720p.BluRay.X264-REWARD-4Planet', 'REWARD'],
  ['Stranger.Things.S01E02.720p.BluRay.X264-REWARD-AlteZachen', 'REWARD'],
  ['Spider-Man Far from Home.2019.1080p.HDRip.X264.AC3-EVO', 'EVO'],
  ['13.Reasons.Why.S01E03.1080p10bit.WEB-DL.Hin-Eng.x265.MSub-KatmovieHD.nu.mkv', 'KatmovieHD'],
  ['The.Fighter.DVDR-MPTDVD', 'MPTDVD'],
  ['Casino.1995.MULTi.1080p.BluRay.x264-FiDELiO', 'FiDELiO'],
  ['The.Green.Mile.1999.1080p.MULTI.READNFO.BluRay.x264-1080', '1080'],
  ['STEPHEN.KINGS.SHAWSHANK.REDEMPTION.-.KING.OF.HORROR.CUSTOM.NORDIC.DVD-6POiNT6', '6POiNT6'],
  ['Inception.PAL.MULTi.DVD9-REVOLTE', 'REVOLTE'],
  ['The.Green.Mile.1999.DVDRip.XviD.iNT-MOViERUSH', 'MOViERUSH'],
  ['Some.Movie.2013.1080p.BluRay.REMUX.AVC.DTS-X.MA.5.1', null],
  ['Some.Movie.2013.1080p.BluRay.REMUX.AVC.DTS-MA.5.1', null],
  ['Movie.Name.2013.1080p.BluRay.REMUX.AVC.DTS-ES.MA.5.1', null],
  ['SomeMovie.1080p.BluRay.DTS-X.264.-D-Z0N3.mkv', 'D-Z0N3'],
  ['SomeMovie.1080p.BluRay.DTS.x264.-Blu-bits.mkv', 'Blu-bits'],
  ['SomeMovie.1080p.BluRay.DTS.x264.-DX-TV.mkv', 'DX-TV'],
  ['SomeMovie.1080p.BluRay.DTS.x264.-FTW-HS.mkv', 'FTW-HS'],
  ['SomeMovie.1080p.BluRay.DTS.x264.-VH-PROD.mkv', 'VH-PROD'],
  ['Some.Dead.Movie.2006.1080p.BluRay.DTS.x264.D-Z0N3', 'D-Z0N3'],
  ['Movie.Title.2010.720p.BluRay.x264.-[YTS.LT]', 'YTS.LT'],
  ['The.Movie.Title.2013.720p.BluRay.x264-ROUGH [PublicHD]', 'ROUGH'],
  [
    'Some.Really.Bad.Movie.Title.[2021].1080p.WEB-HDRip.Dual.Audio.[Hindi.[Clean]. .English].x264.AAC.DD.2.0.By.Full4Movies.mkv-xpost',
    null,
  ],
  ['The.Movie.Title.2013.1080p.10bit.AMZN.WEB-DL.DDP5.1.HEVC-Vyndros', 'Vyndros'],
  ['Movie.Name.2022.1080p.BluRay.x264-[YTS.AG]', 'YTS.AG'],
  ['Movie.Title.2019.1080p.AMZN.WEB-Rip.DDP.5.1.HEVC', null],
];

// From Radarr and Sonarr's ReleaseGroupParserFixture
const upstreamCases: Array<[string, string | null]> = [
  ['Movie Name (2003) (2160p BluRay X265 HEVC 10bit HDR AAC 7.1 Tigole) [QxR]', 'QxR'],
  ['Movie Name in the Movie (2017) (1080p BluRay x265 HEVC 10bit AAC 7.1 Tigole)', 'Tigole'],
  ['Movie Name (2001) 1080p NF WEB-DL DDP2.0 x264-E.N.D', 'E.N.D'],
  ['Movie Name.2018.1080p.Blu-ray.Remux.AVC.DTS-HD.MA.5.1.KRaLiMaRKo', 'KRaLiMaRKo'],
  ['Movie Title 2014 1080p Blu-ray AVC DTS-HD MA 5.1-PTP', 'PTP'],
  ['Movie Name (2021) [Remux-2160p x265 HDR 10-BIT DTS-HD MA 7.1]-FraMeSToR.mkv', 'FraMeSToR'],
  ['[FFF] DATE A LIVE - 01 [BD][720p-AAC][0601BED4]', 'FFF'],
  ['[HorribleSubs] Shirobako - 20 [720p].mkv', 'HorribleSubs'],
  ['[Vivid-Asenshi] Akame ga Kill - 04v2 [266EE983]', 'Vivid-Asenshi'],
  ['Series S01E01 VOSTFR 1080p WEB x265 EAC3 -Hveðrungr', 'Hveðrungr'],
  ['[REQ] Movie.Title.2019.1080p.BluRay.x264-GROUP', 'GROUP'],
  // A bracket that is the whole title isn't a subgroup
  ['[REC] 2 (2009) 1080p WEB-DL-GRP', 'GRP'],
  ['[REC] (2007) [1080p]', null],
  ['[Group] Movie Title (2020) [1080p].mkv', 'Group'],
  // A trailing quality token with one hyphen is not a group
  ['Movie.Title.2016.1080p.WEB-DL', null],
  ['Movie Title 2016 1080p WEB-Rip', null],
  // The bit depth is not a group
  ['Movie.Title.2016.1080p.BluRay.x265-10bit-GRP', 'GRP'],
  ['Movie.Title.2016.1080p.BluRay.x265-10bit', null],
  ['Movie.Title.2016.1080p.BluRay.x265.10bit-GRP', 'GRP'],
  ['Movie.Title.2008.US.Directors.Cut.UHD.BD66.Blu-ray', null],
  // Hyphenated group names aren't split by the single hyphen fast path
  ['Series.Title.S01E01.1080p.WEB.H264.Fight-BB', 'Fight-BB'],
  ['Movie.Title.2019.1080p.BluRay.x264.VH-PROD', 'VH-PROD'],
];

for (const [title, result] of [...cases, ...upstreamCases]) {
  it(`parse group "${title}"`, () => {
    expect(parseGroup(title)).toBe(result);
  });
}

it('parses a leading anime subgroup without the broad subgroup regex', () => {
  expect(parseGroup('[SubsPlease] Show Name - 01 [ABCDEF12].mkv', 'Show Name')).toBe('SubsPlease');
});

it('ignores malformed leading bracket groups beyond the bounded prefix scan', () => {
  const malformedPrefix = `[${'A'.repeat(321)}] Movie.Name.2020.1080p.WEB-DL.x264-GROUP.mkv`;

  expect(parseGroup(malformedPrefix, 'Movie Name')).toBe('GROUP');
});
