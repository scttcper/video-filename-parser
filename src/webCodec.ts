const channels = String.raw`[-_. ]?\d(?:[-_. ]?\d)?(?:CH)?`;
const video = String.raw`(?:X|H)[-_. ]?26[456]|AVC|HEVC|AV1|VP9`;
const audio = String.raw`DD(?:PA?|\+)?${channels}|(?:(?:E-?)?AC-?3|AAC|OPUS|FLAC)(?:${channels})?`;
export const webCodecPattern: string = String.raw`(?:${video}|${audio})(?=\b|_)`;

// Only WEB must be uppercase in a title (The.Dark.Web.H264). Node 22 lacks
// scoped regex flags, so expand the uppercase literals in the codec pattern.
const mixedCaseCodec = webCodecPattern.replaceAll(
  /[A-Z]/g,
  letter => `[${letter}${letter.toLowerCase()}]`,
);
export const webBeforeCodecExp: RegExp = new RegExp(
  String.raw`(?<![a-zA-Z0-9])WEB(?=[-_. ]${mixedCaseCodec})`,
);
