export enum AudioCodec {
  MP3 = 'MP3',
  MP2 = 'MP2',
  DOLBY = 'Dolby Digital',
  EAC3 = 'Dolby Digital Plus',
  AAC = 'AAC',
  FLAC = 'FLAC',
  DTS = 'DTS',
  DTSHD = 'DTS-HD',
  TRUEHD = 'Dolby TrueHD',
  OPUS = 'Opus',
  VORBIS = 'Vorbis',
  PCM = 'PCM',
  LPCM = 'LPCM',
}

// Channels are often glued to the codec: FLAC2.0, TrueHD7.1, AAC2ch. A lookahead, so they stay out of
// the matched source.
const channelsAhead = String.raw`(?=(?:\d(?:[.\s]?\d)?)?(?:ch)?\b)`;

function withChannels(pattern: string): RegExp {
  return new RegExp(String.raw`\b(?:${pattern})${channelsAhead}`, 'i');
}

interface AudioCodecPattern {
  name: string;
  codec: AudioCodec;
  regex: RegExp;
}

const audioCodecPatterns: readonly AudioCodecPattern[] = [
  { name: 'dolby-atmos', codec: AudioCodec.EAC3, regex: /\bDolby[-_. ]?Atmos\b/i },
  {
    name: 'eac3',
    codec: AudioCodec.EAC3,
    // DDPA is DDP with Atmos. No word boundary after DD+, the plus already is one: DD+.5.1
    regex: new RegExp(
      String.raw`\b(?:E-?AC-?3${channelsAhead}|DDPA?(?:\d(?:[.\s-]?\d)?)?\b|DD\+|Dolby[-_. ]?Digital[-_. ]?Plus\b)`,
      'i',
    ),
  },
  { name: 'truehd', codec: AudioCodec.TRUEHD, regex: withChannels('True-?HD') },
  {
    name: 'dolby',
    codec: AudioCodec.DOLBY,
    // Dolby Vision is video
    regex: new RegExp(
      String.raw`\b(?:Dolby-?Digital\b|Dolby\b(?![-_. ]?Vision)|DD(?:\d(?:[.\s-]?\d)?)?\b|AC-?3D?${channelsAhead})`,
      'i',
    ),
  },
  {
    name: 'dts-hd',
    codec: AudioCodec.DTSHD,
    regex: withChannels(String.raw`DTS[-. ]?HD(?:MA|HRA?)?|DTS-?MA|DTS[-.: ]?X`),
  },
  { name: 'dts', codec: AudioCodec.DTS, regex: withChannels('DTS') },
  { name: 'aac', codec: AudioCodec.AAC, regex: withChannels('AAC') },
  { name: 'flac', codec: AudioCodec.FLAC, regex: withChannels('FLAC') },
  { name: 'mp3', codec: AudioCodec.MP3, regex: /\b(?:LAME(?:\d+-\d+|\d{2,})|mp3)\b/i },
  { name: 'mp2', codec: AudioCodec.MP2, regex: /\bmp2\b/i },
  { name: 'lpcm', codec: AudioCodec.LPCM, regex: withChannels('LPCM') },
  { name: 'pcm', codec: AudioCodec.PCM, regex: withChannels('PCM') },
  { name: 'opus', codec: AudioCodec.OPUS, regex: withChannels('Opus') },
  { name: 'vorbis', codec: AudioCodec.VORBIS, regex: /\bVorbis\b/i },
];

export function findAudioCodec(
  title: string,
): { codec: AudioCodec; source: string; index: number } | undefined {
  // An underscore is a word character, so \b would not see the edges of a codec between underscores
  const normalizedTitle = title.replaceAll('_', ' ');
  for (const { codec, regex } of audioCodecPatterns) {
    const result = regex.exec(normalizedTitle);
    if (result) {
      return {
        codec,
        source: title.slice(result.index, result.index + result[0].length),
        index: result.index,
      };
    }
  }

  return undefined;
}

export function parseAudioCodec(title: string): { codec?: AudioCodec; source?: string } {
  const found = findAudioCodec(title);
  return found ? { codec: found.codec, source: found.source } : {};
}
