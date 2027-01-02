import { expect, it } from 'vitest';

import { Channels, parseAudioChannels } from '../src/index.js';

const audioChannelCases: Array<[string, ReturnType<typeof parseAudioChannels>]> = [
  [
    'Hannibal 2001 4K UHD Dolby Vision MP4 DD+5 1 H265-d3g',
    { channels: Channels.SIX, source: '5 1' },
  ],
  ['Aladdin 2019 720p BluRay x264 AC3 5 1-OMEGA', { channels: Channels.SIX, source: '5 1' }],
  [
    'Trespass Against Us (2017) 1080p BluRay x265 6ch -Dtech mkv',
    { channels: Channels.SIX, source: '6ch' },
  ],
  [
    'Abbot and Costello Meet Frankenstein 1948 BluRay 1080p HEVC Dts Stereo-D3FiL3R',
    { channels: Channels.STEREO, source: 'Stereo' },
  ],
  [
    'The.Daily.Show.2015.07.01.Kirsten.Gillibrand.Extended.720p.Comedy.Central.WEBRip.AAC2.0.x264-BTW.mkv',
    { channels: Channels.STEREO, source: '2.0' },
  ],
  ['Movie.Title.DTS.7.1.5.1', { channels: Channels.SEVEN, source: '7.1' }],
  ['Movie.Title.DTS.7 1.5.1', { channels: Channels.SEVEN, source: '7 1' }],
  ['Movie.Title.DTS.7-1.5.1', { channels: Channels.SEVEN, source: '7-1' }],
  ['Movie.Title.DTS.7x1.H264-GROUP', {}],
  ['Movie.Title.AC3.5.1.6ch', { channels: Channels.SIX, source: '5.1' }],
  ['Movie.Title.AAC.6ch', { channels: Channels.SIX, source: '6ch' }],
  ['Movie.Title.2015.1080p.BluRay.8CH.x265', { channels: Channels.SEVEN, source: '8CH' }],
  ['Movie.Title.2015.1080p.WEB-DL.2CH.x265', { channels: Channels.STEREO, source: '2CH' }],
  ['Movie.Title.2015.1080p.BluRay.AAC1ch.x265', { channels: Channels.MONO, source: '1ch' }],
  ['Movie.Title.2015.1080p.WEB-DL.AAC2ch.x265', { channels: Channels.STEREO, source: '2ch' }],
  ['Movie.Title.2015.128ch.x265', {}],
  ['Movie.Title.AAC.2.0.stereo', { channels: Channels.STEREO, source: '2.0' }],
  ['Movie.Title.Audio.stereo', { channels: Channels.STEREO, source: 'stereo' }],
  ['Movie.Title.AAC.1.0.mono', { channels: Channels.MONO, source: '1.0' }],
  ['Movie.Title.Audio.mono', { channels: Channels.MONO, source: 'mono' }],
  ['Movie.Title.DTS.7.1ch', { channels: Channels.SEVEN, source: '7.1ch' }],
  ['Movie.Title.Audio.monolith', {}],
  ['Movie_Title_DDP5.1_H.264-GRP', { channels: Channels.SIX, source: '5.1' }],
  ['Movie_Title_DTS_7.1_x264-GRP', { channels: Channels.SEVEN, source: '7.1' }],
  ['Movie_Title_DD5_1_x264-GRP', { channels: Channels.SIX, source: '5_1' }],
  ['Movie_Title_AAC_2_0_x264-GRP', { channels: Channels.STEREO, source: '2_0' }],
  ['Movie_Title_S02E05_1080p_x264-GRP', {}],
  ['Movie_Title_AAC_stereo_x264-GRP', { channels: Channels.STEREO, source: 'stereo' }],
  ['Movie_Title_Audio_monolith', {}],
  ['Movie.Title.Audio.stereoscopic', {}],
];

for (const [title, result] of audioChannelCases) {
  it(`parse audio channel "${title}"`, () => {
    expect(parseAudioChannels(title)).toEqual(result);
  });
}
