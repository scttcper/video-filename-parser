export enum Channels {
  SEVEN = '7.1',
  SIX = '5.1',
  STEREO = 'stereo',
  MONO = 'mono',
}

const channelPatterns: ReadonlyArray<{ channels: Channels; regex: RegExp }> = [
  { channels: Channels.SEVEN, regex: /(?<!\d)(?:7[\W_][01](?:ch)?|8ch)\b/i },
  {
    channels: Channels.SIX,
    regex: /(?<!\d)((6[\W]0(?:ch)?)(?=[^\d]|$)|(5[\W][01](?:ch)?)(?=[^\d]|$)|5ch|6ch)\b/i,
  },
  { channels: Channels.STEREO, regex: /(?<!\d)(?:2[\W]0(?:ch)?(?=[^\d]|$)|2ch\b)|\bstereo\b/i },
  { channels: Channels.MONO, regex: /(?<!\d)(?:1[\W]0(?:ch)?(?=[^\d]|$)|1ch\b)|\bmono\b/i },
];

const channelCandidateExp =
  /(?:^|[^\d])(?:7[\W_][01]|8ch|[56](?:[\W][01]|ch)|2(?:[\W]0|ch)|1(?:[\W]0|ch)|stereo|mono)/i;

export function findAudioChannels(
  title: string,
): { channels: Channels; source: string; index: number } | undefined {
  // An underscore is a word character, so \b would not see the edges of channels between underscores
  const normalizedTitle = title.replaceAll('_', ' ');
  if (!channelCandidateExp.test(normalizedTitle)) {
    return undefined;
  }

  for (const { channels, regex } of channelPatterns) {
    const match = regex.exec(normalizedTitle);
    if (match) {
      return {
        channels,
        source: title.slice(match.index, match.index + match[0].length),
        index: match.index,
      };
    }
  }
  return undefined;
}

export function parseAudioChannels(title: string): { channels?: Channels; source?: string } {
  const found = findAudioChannels(title);
  return found ? { channels: found.channels, source: found.source } : {};
}
