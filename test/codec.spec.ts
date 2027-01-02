import { expect, it } from 'vitest';

import { parseVideoCodec, VideoCodec } from '../src/index.js';

const cases: Array<[string, ReturnType<typeof parseVideoCodec>['codec']]> = [
  ['Movie_2020_1080p_WEB-DL_AV1_Opus-GRP', VideoCodec.AV1],
  ['Movie_2020_1080p_BluRay_AVC_DTS-GRP', VideoCodec.H264],
  ['Terminator 3 Rise of The Machines 2003 HDDVD XvidHD 720p-NPW', VideoCodec.XVID],
  ['Cloverfield 2008 BRRip XvidHD 720p-NPW', VideoCodec.XVID],
  ['The Interview 2014 1080p WEB-DL x264 AAC MerryXmas', VideoCodec.X264],
  ['Half Baked 1998 HDRip XviD AC3-FLAWL3SS', VideoCodec.XVID],
  ['Hidden Figures 2016 DVDSCR XVID-FrangoAssado', VideoCodec.XVID],
  ['Vice 2018 DVDScr Xvid AC3 HQ Hive-CM8', VideoCodec.XVID],
  ['The Dark Knight[2008]DvDrip-aXXo [pendhu]', undefined],
  ['Bridesmaids[2011][Unrated Edition]DvDrip AC3-aXXo', undefined],
  ['Get Out 2017 BluRay 10Bit 1080p DD5 1 H265-d3g', VideoCodec.H265],
  ['Minions 2015 720p HC HDRip X265 AC3 TiTAN', VideoCodec.X265],
  ["Marvel's The Avengers 2012 BluRay 1080p DD5 1 10Bit H265-d3g", VideoCodec.H265],
  ['Exodus Gods and Kings 2014 MULTi 2160p UHD BluRay x265-SESKAPiLE', VideoCodec.X265],
  ['The Incredibles 2004 BluRay x264-jlw', VideoCodec.X264],
  ['Jack Reacher 2012 720p BluRay X264-AMIABLE', VideoCodec.X264],
  ['Super Troopers 2 2018 1080p WEB-DL H264 AC3-EVO', VideoCodec.H264],
  ['Spaced codec H 264', VideoCodec.H264],
  ['Dotted codec H.265', VideoCodec.H265],
  ['The.Middle.720p.HEVC-MeGusta-Pre', VideoCodec.X265],
  ['Cloud.Atlas.2012.BluRay.1080p.VC1.5.1.WMV-INSECTS', VideoCodec.WMV],
  ['The.Book.Of.Eli.2010.Bluray.VC1.1080P.5.1.WMV-NOVO', VideoCodec.WMV],
  ['Codec variants HEVC x265', VideoCodec.X265],
  ['Codec variants X-vid DivX', VideoCodec.XVID],
  ['Codec variants DVDR', VideoCodec.DVDR],
  ['Movie.2020.720p.AAC2.0.X.264-GRP', VideoCodec.X264],
  ['Movie.2020.1080p.BluRay.x.265-GRP', VideoCodec.X265],
  ['Codec precedence x264 before H264', VideoCodec.H264],
  ['Codec precedence x265 before H265', VideoCodec.H265],
  ['Movie.Title.2024.1080p.WEB-DL.DDP5.1.AV1-GROUP', VideoCodec.AV1],
  ['Movie.Title.2024.2160p.WEB-DL.Opus.VP9-GROUP', VideoCodec.VP9],
  ['Movie.Title.2024.1080p.BluRay.REMUX.AVC.DTS-HD.MA.5.1-GROUP', VideoCodec.H264],
  ['Movie.Title.2024.1080p.BluRay.REMUX.x264.AVC-GROUP', VideoCodec.X264],
];

for (const [title, result] of cases) {
  it(`parse codec for "${title}"`, () => {
    expect(parseVideoCodec(title).codec).toEqual(result);
  });
}
