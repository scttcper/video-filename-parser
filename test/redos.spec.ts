import { expect, it } from 'vitest';

import { filenameParse, parseSeason, parseTitleAndYear } from '../src/index.js';
import { seasonPatterns } from '../src/season/patterns.js';
import { movieTitleYearPatterns } from '../src/title/patterns.js';

// Release names are untrusted input, so no name may make a regex backtrack for seconds.

// CPU time, a busy machine makes wall-clock time several times longer
function measure(run: () => void): number {
  const start = process.cpuUsage();
  run();
  const { user, system } = process.cpuUsage(start);
  return (user + system) / 1000;
}

// Ambiguous repeats doubled the work every few characters. Kept near the length of a real filename,
// so a regression takes seconds and fails instead of hanging the run.
const shortNames = [
  `A - 01${'.01'.repeat(28)}!`,
  `[a] b ${'.01'.repeat(28)}!`,
  `[a] b ${'.01'.repeat(28)}\n!`,
  `A Episode 01${'.01'.repeat(28)}!`,
  `A 1x01${'-e01'.repeat(22)}!`,
  `A [1x01${'-e01'.repeat(22)}!`,
  `[a] b 1x01${'-e01'.repeat(22)}!`,
];

for (const name of shortNames) {
  it(`parses ${JSON.stringify(name.slice(0, 20))}... without exponential backtracking`, () => {
    expect(measure(() => filenameParse(name, true))).toBeLessThan(250);
  });
}

// An earlier pattern can match first and hide a slow one, so try each on its own
for (const { name: pattern, regex } of seasonPatterns) {
  it(`season pattern ${pattern} has no exponential backtracking`, () => {
    for (const name of shortNames) {
      expect(measure(() => regex.exec(name.replace('\n', ' ')))).toBeLessThan(250);
    }
  });
}

// The hash is in front of the version markers, so every marker looks for one and fails
it('movie title patterns do not rescan repeated version markers', () => {
  const name = `[Team] Film [ABCDEF12].${'v1 ['.repeat(120)}!`;
  for (const { regex } of movieTitleYearPatterns) {
    expect(measure(() => regex.exec(name))).toBeLessThan(250);
  }
  expect(measure(() => parseTitleAndYear(name))).toBeLessThan(250);
});

const longNames: Array<[string, string]> = [
  ['dashes', `A${'-'.repeat(5000)}!`],
  ['spaces', `A${' '.repeat(5000)}!`],
  ['mixed separators', `A${' _'.repeat(2500)}!`],
  ['tabs', `A${'\t'.repeat(5000)}!`],
  ['brackets', `A 2008 ${'['.repeat(5000)}`],
  ['dotted numbers', `[a] b ${'.01'.repeat(1666)}!`],
  ['episode labels', `[a] b ${'E100 '.repeat(1000)}\n!`],
  ['release suffixes', `${'-1'.repeat(2500)}!`],
];

for (const [label, name] of longNames) {
  it(`parses a long run of ${label} quickly`, () => {
    expect(measure(() => filenameParse(name))).toBeLessThan(500);
    expect(measure(() => filenameParse(name, true))).toBeLessThan(500);
  });
}

it('reads a line break as a space', () => {
  expect(parseTitleAndYear('Some\nMovie.2008.1080p')).toEqual({
    title: 'Some Movie',
    year: '2008',
  });
  expect(parseSeason('Some\nShow.S01E02.720p')).toMatchObject({
    seriesTitle: 'Some Show',
    seasons: [1],
    episodeNumbers: [2],
  });
  expect(filenameParse('Film.2020.DTS\nHD-GRP').audioCodec).toBe('DTS-HD');
});

it('reads a decimal that only fits the second of two dotted numbers', () => {
  expect(parseSeason('[G] Show 10.12.5 S01E02.mkv')).toMatchObject({
    seriesTitle: 'Show 10 12 5',
    seasons: [1],
    episodeNumbers: [2],
  });
});
