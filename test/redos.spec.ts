import { runInNewContext } from 'node:vm';

import { expect, it } from 'vitest';

import { filenameParse, parseSeason, parseTitleAndYear } from '../src/index.js';
import { matchSeasonPattern, seasonPatterns } from '../src/season/patterns.js';
import { movieTitleYearPatterns } from '../src/title/patterns.js';
import { replaceLineBreaks } from '../src/utils.js';

// Use CPU time so a busy machine doesn't fail the test. A separate wall-clock limit can
// interrupt a stuck synchronous regex, even if it never returns to the test runner.
function expectFast(parse: () => void, limitMs = 500): void {
  const start = process.cpuUsage();
  runInNewContext('parse()', { parse }, { timeout: 5000 });
  const { user, system } = process.cpuUsage(start);
  expect((user + system) / 1000).toBeLessThan(limitMs);
}

// These used to take seconds at the length of a real filename.
const shortNames = [
  `A - 01${'.01'.repeat(28)}!`,
  `[a] b ${'.01'.repeat(28)}!`,
  `[a] b ${'.01'.repeat(28)}\n!`,
  `A Episode 01${'.01'.repeat(28)}!`,
  `A 1x01${'-e01'.repeat(22)}!`,
  `A [1x01${'-e01'.repeat(22)}!`,
  `[a] b 1x01${'-e01'.repeat(22)}!`,
];

it('parses ambiguous episode lists without exponential backtracking', () => {
  expectFast(() => {
    for (const name of shortNames) {
      filenameParse(name, true);
    }
  }, 250);
});

// An earlier pattern can match first and hide a slow one, so try each on its own.
for (const pattern of seasonPatterns) {
  it(`parses ambiguous lists with the ${pattern.name} pattern`, () => {
    expectFast(() => {
      for (const input of shortNames) {
        const title = replaceLineBreaks(input);
        const match = matchSeasonPattern(pattern, title);
        if (match?.groups) {
          pattern.parse(match, title);
        }
      }
    }, 250);
  });
}

// The hash is in front of the version markers, so searching after each one always fails.
it('movie title patterns do not rescan repeated version markers', () => {
  const name = `[Team] Film [ABCDEF12].${'v1 ['.repeat(10_000)}!`;
  expectFast(() => {
    for (const { regex } of movieTitleYearPatterns) {
      regex.exec(name);
    }
    parseTitleAndYear(name);
  });
});

const longNames: Array<[string, string]> = [
  ['dashes', `A${'-'.repeat(10_000)}!`],
  ['spaces', `A${' '.repeat(10_000)}!`],
  ['mixed separators', `A${' _'.repeat(5000)}!`],
  ['tabs', `A${'\t'.repeat(10_000)}!`],
  ['brackets', `A 2008 ${'['.repeat(40_000)}`],
  ['dotted numbers', `[a] b ${'.01'.repeat(10_000)}!`],
  ['numbers after a hash', `Show [ABCDEF12].${'.01'.repeat(12_000)}!`],
  ['episodes before a tag', `Show.${'S01E02.'.repeat(5000)}[Group]`],
  ['episode labels', `[a] b ${'E100 '.repeat(2000)}\n!`],
  ['season and episode words', `Show_${'Season_01_Episode_'.repeat(2000)}!`],
  ['release suffixes', `${'-1'.repeat(5000)}!`],
  ['edition tags', `Movie${'.Extended'.repeat(5000)}`],
  ['language tags', `Movie${'.GERMAN'.repeat(6000)}`],
  ['episode tags', `Show.S01E02.${'[tag]'.repeat(10_000)}Title`],
];

for (const [label, name] of longNames) {
  it(`parses a long run of ${label} quickly`, () => {
    expectFast(() => filenameParse(name));
    expectFast(() => filenameParse(name, true));
  });
}

for (const lineBreak of ['\n', '\r', '\r\n', '\u2028', '\u2029']) {
  it(`reads ${JSON.stringify(lineBreak)} as a single space`, () => {
    expect(parseTitleAndYear(`Some${lineBreak}Movie.2008.1080p`)).toEqual({
      title: 'Some Movie',
      year: '2008',
    });
    expect(parseSeason(`Some${lineBreak}Show.S01E02.720p`)).toMatchObject({
      seriesTitle: 'Some Show',
      seasons: [1],
      episodeNumbers: [2],
    });
    expect(filenameParse(`Film.2020.DTS${lineBreak}HD-GRP`).audioCodec).toBe('DTS-HD');
  });
}
