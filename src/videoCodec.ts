export enum VideoCodec {
  X265 = 'x265',
  X264 = 'x264',
  H264 = 'h264',
  H265 = 'h265',
  WMV = 'WMV',
  XVID = 'xvid',
  DVDR = 'dvdr',
  AV1 = 'av1',
  VP9 = 'vp9',
}

const codecPatterns: Array<{ codec: VideoCodec; regex: RegExp }> = [
  { codec: VideoCodec.H264, regex: /h[-_. ]?264/i },
  { codec: VideoCodec.H265, regex: /h[-_. ]?265/i },
  { codec: VideoCodec.X265, regex: /x[-_. ]?265|HEVC/i },
  { codec: VideoCodec.X264, regex: /x[-_. ]?264/i },
  { codec: VideoCodec.XVID, regex: /XvidHD|X-?vid|divx/i },
  { codec: VideoCodec.WMV, regex: /WMV/i },
  { codec: VideoCodec.DVDR, regex: /DVDR\b/i },
  { codec: VideoCodec.AV1, regex: /\bAV1\b/i },
  { codec: VideoCodec.VP9, regex: /\bVP9\b/i },
  { codec: VideoCodec.H264, regex: /\bAVC\b/i },
];

export const codecExp: RegExp = new RegExp(
  codecPatterns.map(({ regex }) => regex.source).join('|'),
  'i',
);

export function findVideoCodec(
  title: string,
): { codec: VideoCodec; source: string; index: number } | undefined {
  // An underscore is a word character, so \b would not see the edges of AV1 between underscores
  const normalizedTitle = title.replaceAll('_', ' ');
  for (const { codec, regex } of codecPatterns) {
    const match = regex.exec(normalizedTitle);
    if (match) {
      return {
        codec,
        source: title.slice(match.index, match.index + match[0].length),
        index: match.index,
      };
    }
  }

  return undefined;
}

export function parseVideoCodec(title: string): { codec?: VideoCodec; source?: string } {
  const found = findVideoCodec(title);
  return found ? { codec: found.codec, source: found.source } : {};
}
