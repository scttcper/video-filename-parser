import { expect, it } from 'vitest';

import { isMulti, Language, parseLanguage, parseTitleAndYear } from '../src/index.js';

const languageCases: Array<[string, Language[]]> = [
  ['Castle.2009.S01E14.English.HDTV.XviD-LOL', [Language.English]],
  ['Castle.2009.S01E14.French.HDTV.XviD-LOL', [Language.French]],
  [
    'Ouija.Origin.of.Evil.2016.MULTi.TRUEFRENCH.1080p.BluRay.x264-MELBA',
    [Language.French, Language.English],
  ],
  ['Everest.2015.FRENCH.VFQ.BDRiP.x264-CNF30', [Language.French]],
  [
    'Showdown.In.Little.Tokyo.1991.MULTI.VFQ.VFF.DTSHD-MASTER.1080p.BluRay.x264-ZombiE',
    [Language.French, Language.English],
  ],
  ['The.Polar.Express.2004.MULTI.VF2.1080p.BluRay.x264-PopHD', [Language.French, Language.English]],
  ['Castle.2009.S01E14.Spanish.HDTV.XviD-LOL', [Language.Spanish]],
  ['Castle.2009.S01E14.German.HDTV.XviD-LOL', [Language.German]],
  ['Wolfgirl.German.2001.DVDRiP.XviD-MFTW', [Language.German]],
  ['A.German.Life.Extended.Cut.2016.1080p.BluRay.x264-GRP', [Language.English]],
  ['Castle.2009.S01E14.Italian.HDTV.XviD-LOL', [Language.Italian]],
  ['Castle.2009.S01E14.Danish.HDTV.XviD-LOL', [Language.Danish]],
  ['Castle.2009.S01E14.Dutch.HDTV.XviD-LOL', [Language.Dutch]],
  ['Castle.2009.S01E14.Japanese.HDTV.XviD-LOL', [Language.Japanese]],
  ['Castle.2009.S01E14.Cantonese.HDTV.XviD-LOL', [Language.Cantonese]],
  ['Castle.2009.S01E14.Mandarin.HDTV.XviD-LOL', [Language.Mandarin]],
  ['Castle.2009.S01E14.Korean.HDTV.XviD-LOL', [Language.Korean]],
  ['Castle.2009.S01E14.Russian.HDTV.XviD-LOL', [Language.Russian]],
  ['Castle.2009.S01E14.Ukrainian.HDTV.XviD-LOL', [Language.Ukrainian]],
  ['Castle.2009.S01E14.Ukr.HDTV.XviD-LOL', [Language.Ukrainian]],
  ['Castle.2009.S01E14.Polish.HDTV.XviD-LOL', [Language.Polish]],
  [
    'Example.Title.1999.Cze.Pol.Jpn.2160p.BluRay.x265-GRP',
    [Language.Japanese, Language.Czech, Language.Polish],
  ],
  ['Series.S01E03.Episode.Title.GER.POL.1080p.WEB-DL', [Language.German, Language.Polish]],
  ['The.Incredible.Dr.Pol.1080p.WEB-DL', [Language.English]],
  ['Castle.2009.S01E14.Vietnamese.HDTV.XviD-LOL', [Language.Vietnamese]],
  ['Castle.2009.S01E14.Swedish.HDTV.XviD-LOL', [Language.Swedish]],
  ['Castle.2009.S01E14.Norwegian.HDTV.XviD-LOL', [Language.Norwegian]],
  ['Castle.2009.S01E14.Finnish.HDTV.XviD-LOL', [Language.Finnish]],
  ['Castle.2009.S01E14.Turkish.HDTV.XviD-LOL', [Language.Turkish]],
  ['Castle.2009.S01E14.Czech.HDTV.XviD-LOL', [Language.Czech]],
  ['Castle.2009.S01E14.Portuguese.HDTV.XviD-LOL', [Language.Portuguese]],
  ['Revolution S01E03 No Quarter 2012 WEB-DL 720p Nordic-philipo mkv', [Language.Nordic]],
  ['Constantine.2014.S01E01.WEBRiP.H264.AAC.5.1-NL.SUBS', [Language.Dutch]],
  ['Castle.2009.S01E14.HDTV.XviD.HUNDUB-LOL', [Language.Hungarian]],
  ['Castle.2009.S01E14.HDTV.XviD.ENG.HUN-LOL', [Language.English, Language.Hungarian]],
  ['Castle.2009.S01E14.HDTV.XviD.HUN-LOL', [Language.Hungarian]],
  ['Castle.2009.S01E14.HDTV.XviD.CZ-LOL', [Language.Czech]],
  [
    'Example.Title.1999.ENG.CZE.THA.2160p.BluRay.x265-GRP',
    [Language.English, Language.Czech, Language.Thai],
  ],
  ['Example.Title.1999.CES.1080p.WEB-DL-GRP', [Language.Czech]],
  ['Tha.Cartoon.2026.1080p.WEB-DL-GRP', [Language.English]],
  ['Peter.Rabbit.2.The.Runaway.2021.LATViAN.2160p.UHD.BLURAY.x265-UNDERDOG', [Language.Latvian]],
  [
    'Peter.Rabbit.2.The.Runaway.2021.LiTHUANiAN.2160p.UHD.BLURAY.x265-UNDERDOG',
    [Language.Lithuanian],
  ],
  [
    'Passengers.2016.German.DL.AC3.Dubbed.1080p.WebHD.h264.iNTERNAL-PsO',
    [Language.German, Language.English],
  ],
  ['Smurfs.​The.​Lost.​Village.​2017.​1080p.​BluRay.​HebDub.​x264-​iSrael', [Language.Hebrew]],
  ['The Danish Girl 2015', [Language.English]],
  [
    'Nocturnal Animals (2016) MULTi VFQ English [1080p] BluRay x264-PopHD',
    [Language.English, Language.French],
  ],
  ['Wonder.Woman.2017.720p.BluRay.DD5.1.x264-TayTO.CZ-FTU', [Language.Czech]],
  [
    'Fantastic.Beasts.The.Crimes.Of.Grindelwald.2018.2160p.WEBRip.x265.10bit.HDR.DD5.1-GASMASK',
    [Language.English],
  ],
  [
    'Nick.and.Norahs.Infinite.Playlist.2008.CATALAN.MULTi.1080p.BluRay.x264-DESPACiTO',
    [Language.Catalan, Language.English],
  ],
  [
    'Harry.Potter.And.The.Order.Of.The.Phoenix.2007.CHINESE.2160p.UHD.BluRay.X265-HOA',
    [Language.Chinese],
  ],
  [
    'Seven.Years.of.Night.2018.PL.DUAL.1080p.BluRay.x264-FLAME',
    [Language.Polish, Language.English],
  ],
  ['Tenet.2020.THAI.2160p.UHD.BLURAY.x265-HOA', [Language.Thai]],
  [
    'Tenet 2020 1080p Multi Eng Hin Tam iMax BluRay 10Bit DD5 1 H265-IPT',
    [Language.English, Language.Hindi, Language.Tamil],
  ],
  [
    'The Flying Guillotine 1975 CHI ENG DTS-HD DTS 1080p BluRay x264 HQ-TUSAHD',
    [Language.English, Language.Chinese],
  ],
  [
    'The Incredible Story Of The Giant Pear 2017 SWE DAN DTS-HD DTS MULTISUBS 1080p BluRay x264 HQ-TUSAHD',
    [Language.Danish, Language.Swedish],
  ],
  [
    'Wonder.Woman.1984.2020.PLDUB.DUAL.HDR10Plus.2160p.UHD.BluRay.x265.iNTERNAL-PLHD',
    [Language.Polish, Language.English],
  ],
  ['Wadjda.2012.ARABiC.1080p.BluRay.x264-CONSTANT', [Language.Arabic]],
  ['Arabic.12.1982.1080p.BluRay.x264-ROVERS', [Language.English]],
  ['No.Country.for.Old.Men.1080p.BluRay.x264-HiGHTiMES', [Language.English]],
  ['Cars.2.2011.ESTONiAN.DVDRip.x264-EMX', [Language.Estonian]],
  ['Gota.Kanal.3.Bakom.Kulisserna.SWEDiSH.PDTV.XViD-PRiNCE', [Language.Swedish]],
  ['The.Negotiator.HUN.DVDRip.XviD-HXT', [Language.Hungarian]],
  ['VJ.Special.070119.KOR.SDTV.XViD-YYK', [Language.Korean]],
  ['VJ.Special.070119.KOR.SD.TV.XViD-YYK', [Language.Korean]],
  ['The.Negotiator.HUN.ENG.DVDRip.XviD-HXT', [Language.English, Language.Hungarian]],
  ['FIRE.AND.ICE.1080p.BluRay.x264-GRP', [Language.English]],
  ['Danskernes.Egen.Historie.Folkefester.DANiSH.PAL.DVDR-2f4u', [Language.Danish]],
  ['Karaula.2006.SLOVENiAN.SUBBED.1080p.HDTV.H264-RADiOACTiVE', [Language.Slovenian]],
  ['Some.Movie.2020.CROATIAN.1080p.WEB.H264-GRP', [Language.Croatian]],
  ['Ghost.In.The.Cell.2026.INDONESIAN.1080p.BLURAY.x264-HOA', [Language.Indonesian]],
  ['Kahalili.2023.TAGALOG.1080p.BLURAY.x264-HOA', [Language.Filipino]],
  ['Snoopy.Presenta.Natale.Con.Snoopy.iTALiAN.720p.WEB.H264-NTROPiC', [Language.Italian]],
  ['Cars.2.2011.EN.SE.FI.PAL.DVDR-AMIRITE', [Language.English, Language.Swedish, Language.Finnish]],
  ['Cars.2.2011.FI.PAL.DVDR-AMIRITE', [Language.Finnish]],
  ['Castle.2009.S01E14.HDTV.XviD.SK-LOL', [Language.Slovak]],
  [
    'Cars.2.2011.ENG.DK.NO.ICE.READ.NFO.PAL.DVDR-WILDER',
    [Language.English, Language.Danish, Language.Icelandic, Language.Norwegian],
  ],
  ['Scarface.1983.CE.UNCUT.DVDRip.XviD.iNT-TURKiSO', [Language.English]],
  ['Scarface.1983.20th.AE.iNTERNAL.DVDRip.XviD-MHQ', [Language.English]],
  [
    'The.Conjuring.The.Devil.Made.Me.Do.It.2021.SUBFRENCH.2160p.WEB.H265-McNULTY',
    [Language.French],
  ],
  ['Get.Him.To.The.Greek.UNRATED.FRENCH.720p.BluRay.x264-NERDHD', [Language.French]],
  ['Maennertrip.UNRATED.German.AC3.Dubbed.1080p.Bluray.x264-CIS', [Language.German]],
  ['Maennertrip.TS.MD.German.XViD.iNTERNAL-AOE', [Language.German]],
  ['Maennertrip.EXTENDED.German.AC3.BDRip.XviD-RedRay', [Language.German]],
  ['Get.Him.To.The.Greek.TRUEFRENCH.DVDRip.XviD-REVOLTE', [Language.French]],
  ['The.Social.Network.R5.LD.German.XviD-CinePlexx', [Language.German]],
  ['The.Social.Network.R5.LiNE.XviD-TWiZTED', [Language.English]],
  ['Example.Movie.2020.1080p.BluRay.x264-SpanishFly', [Language.English]],
  ['Incassable.TRUE.FRENCH.PROPER.READ.NFO.DVDRiP.DiVX.SBC-KFT', [Language.French]],
  ['Space.Jam.A.New.Legacy.2021.ROMANiAN.2160p.UHD.BLURAY.x265-UNDERDOG', [Language.Romanian]],
  ['Space.Jam.A.New.Legacy.2021.RoDubbed.2160p.UHD.BLURAY.x265-UNDERDOG', [Language.Romanian]],
  ['Space.Jam.A.New.Legacy.2021.RO.2160p.UHD.BLURAY.x265-UNDERDOG', [Language.Romanian]],
  ['Spider-Man.No.Way.Home.2021.SLOVAK.2160p.UHD.BLURAY.x265-UNDERDOG', [Language.Slovak]],
  [
    'A.Serbian.Film.2010.SERBIAN.UnCut.DTS-HD.DTS.NORDICSUBS.1080p.BluRay.x264.HQ-TUSAHD',
    [Language.Serbian, Language.Nordic],
  ],
  ['Movie.Title.2021.1080p.WEB-DL.ESP.x264-GRP', [Language.Spanish]],
  ['Movie.Title.2021.Castellano.1080p.WEB-DL.x264-GRP', [Language.Spanish]],
  ['Movie.Title.2021.GER.DL.1080p.BluRay.x264-GRP', [Language.German, Language.English]],
  ['Movie.Title.2021.Deutsch.1080p.BluRay.x264-GRP', [Language.German]],
  ['Movie.Title.2021.FRE.1080p.BluRay.x264-GRP', [Language.French]],
  ['Movie.Title.2021.JAP.1080p.BluRay.x264-GRP', [Language.Japanese]],
  ['Movie.Title.2021.KOR.1080p.WEB-DL.x264-GRP', [Language.Korean]],
  ['Movie.Title.2021.VIE.1080p.WEB-DL.x264-GRP', [Language.Vietnamese]],
  ['Movie.Title.2021.1080p.WEB-DL.Dublado.x264-GRP', [Language.Brazilian]],
  ['Movie.Title.2021.1080p.WEB-DL.Telugu.x264-GRP', [Language.Telugu]],
  ['Movie.Title.2021.1080p.WEB-DL.Malayalam.x264-GRP', [Language.Malayalam]],
  ['Movie.Title.2021.1080p.WEB-DL.Kannada.x264-GRP', [Language.Kannada]],
  // Language after the season/episode token, where the parsed title runs past it
  ['Series.Title.S13E11.Ausgebacken.German.AmazonSD.h264-4SF', [Language.German]],
  // A language word in the episode title isn't the release language, only one right before the tags
  ['Seinfeld.S02E11.The.Chinese.Restaurant.1080p.WEB.H264-GRP', [Language.English]],
  ['The.Simpsons.S17E08.The.Italian.Bob.720p.HDTV.x264-GRP', [Language.English]],
  ['show.name.s01e05.spanish.flu.1080p.web.h264-grp', [Language.English]],
  ['Show.Name.2019.S01E05.German.Engineering.1080p.WEB.H264-GRP', [Language.English]],
  ['Show Name - S01E05 - The French Connection', [Language.English]],
  ['SHOW.NAME.S01E05.NO.QUARTER.720P.HDTV.X264-GRP', [Language.English]],
  ['Show.Name.S01E05.The.Italian.Bob.GERMAN.1080p.WEB.H264-GRP', [Language.German]],
  ['Show.Name.S01E05.Episode.Title.German.WEB.H264-GRP', [Language.German]],
  ['Show.Name.S01E05.Episode.Title.NO.720p.HDTV.x264-GRP', [Language.Norwegian]],
  ['Show.Name.S01E05.Episode.Title.POR.1080p.WEB.H264-GRP', [Language.Portuguese]],
  ['Show.Name.S01E05.Episode.Title.cat.DD5.1.720p.HDTV.x264-GRP', [Language.Catalan]],
  ['Show.Name.S01E05.Episode.Title.2xUKR.1080p.WEB.H264-GRP', [Language.Ukrainian]],
  ['Show.Name.S01E05.Por.Favor.1080p.WEB.H264-GRP', [Language.English]],
  ['Show.Name.S01E05.French.1080p.WEB.H264-GRP', [Language.French]],
  // Service and disc tags between the language and the resolution
  ['Show.Name.S01E05.Episode.Title.German.AMZN.1080p.WEB.H264-GRP', [Language.German]],
  ['Show.Name.S01E05.Episode.Title.German.BluRay.1080p.x264-GRP', [Language.German]],
  ['Show.Name.S01E05.Episode.Title.GERMAN.REMUX.x264-GRP', [Language.German]],
  ['Show.Name.S01E05.Episode.Title.French.NF.WEB-DL.1080p-GRP', [Language.French]],
  // Words ending in rip aren't rips
  ['Show.Name.S01E05.Trip.to.the.Chinese.Restaurant.1080p.WEB.H264-GRP', [Language.English]],
  ['Show.Name.S01E05.Grip.Italian.Bob.1080p.WEB.H264-GRP', [Language.English]],
  ['Series.Title.1x04.ITA.WEBMux.x264-NovaRip', [Language.Italian]],
  ['Series - S03E10 - Episode #3.10 - rus 720p WEBDL (LostFilm)', [Language.Russian]],
  ['Tokyo Ghoul: RE S2 - Episode 4 VOSTFR (1080p)', [Language.French]],
  // Missing aliases
  [
    'Parasite.2019.MULTi.VFI.WEBrip.2160p.HDR.x265.True.HD-Tokuchi',
    [Language.French, Language.English],
  ],
  ['Movie.Title.2016.Latvian.LV.1080p.WEB-DL', [Language.Latvian]],
  ['Movie.Title.2016.SWISSGERMAN.1080p.WEB-DL', [Language.German]],
  ['Movie.Title.2016.PLDUB.LEKPL.1080p.WEB-DL', [Language.Polish]],
  ['Movie.Title.2016.Català.1080p.WEB-DL', [Language.Catalan]],
  ['Movie Title (2024) [1080p] [Ukr+3xUkr]', [Language.Ukrainian]],
  // Case sensitive codes and markers
  ['Movie.Title.2016.GERMAN.DE.1080p.WEB-DL', [Language.German]],
  ['Movie.Title.2016.BG.1080p.WEB-DL', [Language.Bulgarian]],
  // DTS and SUB next to a code aren't languages in any case
  ['Movie.2020.dts.ES.1080p', [Language.English]],
  ['Movie.2020.Sub.DE.1080p', [Language.English]],
  ['Movie.2020.ES.1080p', [Language.Spanish]],
  ['[abc] My Series - 01 [繁中]', [Language.Chinese]],
  ['[Erai-raws] To Be Series - 14 (JA) [1080p CR WEB-DL AVC AAC][MultiSub]', [Language.Japanese]],
  ['Movie.Title.2016.German.ML.1080p.WEB-DL', [Language.German, Language.English]],
  // "no" is only Norwegian in upper case
  ['The Wire S01-05 WS BDRip X264-REWARD-No Rars', [Language.English]],
  ['[Doki] Mahouka Koukou no Rettousei - 07 (1280x720 Hi10P AAC) [80AF7DDE]', [Language.English]],
];

for (const [title, result] of languageCases) {
  it(`parse language "${title}"`, () => {
    expect(parseLanguage(title)).toEqual(result);
  });
}

const languageCodeCases: Array<[string, Language]> = [
  ['HEB', Language.Hebrew],
  ['FIN', Language.Finnish],
  ['NOR', Language.Norwegian],
  ['DUT', Language.Dutch],
  ['NLD', Language.Dutch],
  ['GRE', Language.Greek],
  ['ELL', Language.Greek],
  ['RUM', Language.Romanian],
  ['RON', Language.Romanian],
  ['BUL', Language.Bulgarian],
  ['ARA', Language.Arabic],
  ['HRV', Language.Croatian],
  ['SRP', Language.Serbian],
  ['SLV', Language.Slovenian],
  ['SLK', Language.Slovak],
  ['LIT', Language.Lithuanian],
  ['EST', Language.Estonian],
];

for (const [code, language] of languageCodeCases) {
  it(`parse language code ${code}`, () => {
    expect(parseLanguage(`Movie.Title.2016.${code}.1080p.WEB-DL.H264-GRP`)).toEqual([language]);
    expect(parseLanguage(`Show.S01E02.${code}.ENG.1080p.WEB.H264-GRP`)).toEqual(
      expect.arrayContaining([language, Language.English]),
    );
    const { title } = parseTitleAndYear(`Movie.Title.${code}.1080p.WEB-DL.H264-GRP`);
    expect(title).toBe('Movie Title');
  });
}

it('does not read title words as language codes', () => {
  for (const name of [
    'The.Rum.Diary.2011.1080p.BluRay.x264-GRP',
    'Captain.Ron.1992.1080p.BluRay.x264-GRP',
    'Show.S01E02.Neither.Here.Nor.There.1080p.WEB.H264-GRP',
    // Right in front of the release tags, where the language usually is
    'Show.S01E02.Captain.Ron.1080p.WEB.H264-GRP',
    'Show.S01E02.Bottle.of.Rum.720p.HDTV.x264-GRP',
    'Show.S10E18.Fin.1080p.WEB.H264-GRP',
    'show.s01e02.bottle.of.rum.720p.hdtv.x264-grp',
  ]) {
    expect(parseLanguage(name)).toEqual([Language.English]);
  }
});

it('reads an upper case code after the episode title as the language', () => {
  expect(parseLanguage('Show.S01E02.Episode.Title.FIN.1080p.WEB.H264-GRP')).toEqual([
    Language.Finnish,
  ]);
});

const multiCases: Array<[string]> = [
  ['Ouija.Origin.of.Evil.2016.MULTi.TRUEFRENCH.1080p.BluRay.x264-MELBA'],
  ['Showdown.In.Little.Tokyo.1991.MULTI.VFQ.VFF.DTSHD-MASTER.1080p.BluRay.x264-ZombiE'],
  ['The.Polar.Express.2004.MULTI.VF2.1080p.BluRay.x264-PopHD'],
  ['Star.Trek.Der.Film.1979.German.DL.2160p.UHD.BluRay.HEVC-UNTHEVC'],
];

for (const [title] of multiCases) {
  it(`parse multi language "${title}"`, () => {
    expect(isMulti(title)).toBe(true);
  });
}

it('does not treat WEB.DL as multi-language', () => {
  expect(isMulti('Movie.2020.1080p.WEB.DL.x264-GROUP')).toBeUndefined();
});
