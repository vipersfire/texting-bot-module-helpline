import { expect } from 'chai';
import { describe, it } from 'mocha';

import { commandHelpers, commonHelpers, matchmakerHelpers, validatorHelpers } from '../src/helpers';
import {
  extractCommandBody,
  processCommandBody,
} from '../src/helpers/helpers.command';
import { buildNormalizedCharacters, normalizeForMatch as normalizeCommon } from '../src/helpers/helpers.common';
import { findGroupMatch } from '../src/helpers/helpers.matchmaker';
import { hasValidGroupBoundary, ValidateAndProcessCommandBody } from '../src/helpers/helpers.validator';
import { GroupInterfaces } from '../src/interfaces';

import { TEXTING_BOT_GROUPS } from './data';

describe('helpers domain', () => {
  describe('barrel exports', () => {
    it('re-exports every helper namespace from the direct modules', () => {
      expect(commandHelpers.extractCommandBody, 'commandHelpers namespace').to.equal(extractCommandBody);
      expect(commandHelpers.processCommandBody, 'commandHelpers namespace').to.equal(processCommandBody);
      expect(commonHelpers.normalizeForMatch, 'commonHelpers namespace').to.equal(normalizeCommon);
      expect(commonHelpers.buildNormalizedCharacters, 'commonHelpers namespace').to.equal(buildNormalizedCharacters);
      expect(matchmakerHelpers.findGroupMatch, 'matchmakerHelpers namespace').to.equal(findGroupMatch);
      expect(validatorHelpers.hasValidGroupBoundary, 'validatorHelpers namespace').to.equal(hasValidGroupBoundary);
      expect(validatorHelpers.ValidateAndProcessCommandBody, 'validatorHelpers namespace').to.equal(
        ValidateAndProcessCommandBody,
      );
    });
  });

  describe('commandHelpers.extractCommandBody', () => {
    it('returns the text after the prefix including leading whitespace', () => {
      expect(
        extractCommandBody('txt hotline hello'),
        'body should retain the whitespace immediately after the prefix for offset tracking',
      ).to.equal(' hotline hello');
    });

    it('matches the prefix case-insensitively', () => {
      for (const prefix of ['TXT', 'Txt', 'tXt', 'tXT']) {
        expect(extractCommandBody(`${prefix} hotline hi`), `prefix ${prefix} should be accepted`).to.equal(
          ' hotline hi',
        );
      }
    });

    it('ignores leading whitespace before the prefix', () => {
      expect(extractCommandBody('   \t\n txt hotline hi'), 'leading whitespace must be trimmed').to.equal(
        ' hotline hi',
      );
    });

    it('returns an empty string when the input is only the prefix', () => {
      expect(extractCommandBody('txt'), 'bare prefix is a valid command with an empty body').to.equal('');
      expect(extractCommandBody('  TXT  '), 'padded bare prefix keeps trailing whitespace').to.equal('  ');
    });

    it('preserves tabs, newlines, and repeated spaces after the prefix', () => {
      expect(extractCommandBody('txt\t\n  hotline\thello'), 'post-prefix whitespace must be untouched').to.equal(
        '\t\n  hotline\thello',
      );
    });

    it('rejects malformed or missing prefixes', () => {
      const invalidInputs = ['', '   ', 'hotline hello', 'tx hotline hello', 'txting hotline hello', 'text hotline', 'hi txt hotline', 'txt-hotline hi'];
      for (const input of invalidInputs) {
        expect(extractCommandBody(input), `input ${JSON.stringify(input)} must not match the prefix`).to.equal(null);
      }
    });

    it('returns null for non-string inputs', () => {
      const invalidInputs = [null, undefined, 0, 42, true, false, {}, []];
      for (const input of invalidInputs) {
        expect(
          extractCommandBody(input as unknown as string),
          `non-string input ${String(input)} must be rejected safely`,
        ).to.equal(null);
      }
    });

    it('treats text after a valid prefix boundary literally', () => {
      expect(extractCommandBody('txt .* hotline hi'), 'regex metacharacters in the body are literal').to.equal(
        ' .* hotline hi',
      );
      expect(extractCommandBody('txt.* hotline hi'), 'prefix must still end on a whitespace boundary').to.equal(null);
    });
  });

  describe('commandHelpers.processCommandBody', () => {
    const matchFor = (body: string, group: GroupInterfaces.Group, normalizedLength: number): GroupInterfaces.GroupMatch => {
      const chars = buildNormalizedCharacters(body);
      const lastMatched = chars[normalizedLength - 1];
      return {
        group,
        messageStartIndex: lastMatched ? lastMatched.originalIndex + 1 : 0,
        normalizedLength,
      };
    };

    it('returns the matched group id and trimmed message', () => {
      const group = TEXTING_BOT_GROUPS[0];
      const body = ' hotline hello';
      const match = matchFor(body, group, 7);

      expect(processCommandBody(body, match), 'groupId and messageToSend must be derived from the match').to.deep.equal({
        groupId: '1',
        messageToSend: 'hello',
      });
    });

    it('trims only outer whitespace and keeps interior spacing and punctuation', () => {
      const body = '  hotline   Hello,  world!  @#$  \n';
      const group = { id: 'g1', name: 'Hotline' };
      const match = matchFor(body, group, 7);

      expect(processCommandBody(body, match), 'inner whitespace and punctuation must be preserved').to.deep.equal({
        groupId: 'g1',
        messageToSend: 'Hello,  world!  @#$',
      });
    });

    it('returns an empty message when the command ends at the group name', () => {
      const body = '   hotline   ';
      const match = matchFor(body, TEXTING_BOT_GROUPS[0], 7);

      expect(processCommandBody(body, match), 'empty payload is allowed after a valid group').to.deep.equal({
        groupId: '1',
        messageToSend: '',
      });
    });

    it('preserves multiline message content', () => {
      const body = ' hotline\nline one\nline two\t';
      const match = matchFor(body, TEXTING_BOT_GROUPS[0], 7);

      expect(processCommandBody(body, match), 'internal newlines must remain intact').to.deep.equal({
        groupId: '1',
        messageToSend: 'line one\nline two',
      });
    });

    it('does not re-interpret group names or txt prefixes inside the message', () => {
      const body = ' hotline txt hotline';
      const match = matchFor(body, TEXTING_BOT_GROUPS[0], 7);

      expect(processCommandBody(body, match), 'message payload must be returned verbatim after trimming').to.deep.equal({
        groupId: '1',
        messageToSend: 'txt hotline',
      });
    });
  });

  describe('commonHelpers.normalizeForMatch', () => {
    it('lowercases and removes all whitespace runs', () => {
      expect(normalizeCommon('  HoT \t LiNe\n '), 'case and spacing must be ignored').to.equal('hotline');
    });

    it('returns an empty string for empty or whitespace-only input', () => {
      expect(normalizeCommon(''), 'empty input').to.equal('');
      expect(normalizeCommon(' \t\n\r '), 'whitespace-only input').to.equal('');
    });

    it('keeps punctuation and non-ASCII characters', () => {
      expect(normalizeCommon('Team-A  Ops!'), 'punctuation is significant').to.equal('team-aops!');
      expect(normalizeCommon('CAFÉ   ÉCLAIR'), 'unicode characters are preserved').to.equal('cafééclair');
    });
  });

  describe('commonHelpers.buildNormalizedCharacters', () => {
    it('records original indices for lowercased non-whitespace characters', () => {
      expect(buildNormalizedCharacters('a B\tc'), 'indices must map back to the raw string').to.deep.equal([
        { character: 'a', originalIndex: 0 },
        { character: 'b', originalIndex: 2 },
        { character: 'c', originalIndex: 4 },
      ]);
    });

    it('returns an empty list for empty or whitespace-only input', () => {
      expect(buildNormalizedCharacters(''), 'empty string').to.deep.equal([]);
      expect(buildNormalizedCharacters(' \t\n '), 'whitespace-only string').to.deep.equal([]);
    });

    it('keeps punctuation and unicode characters in order', () => {
      expect(buildNormalizedCharacters(' Ü-1 '), 'punctuation and unicode must be retained').to.deep.equal([
        { character: 'ü', originalIndex: 1 },
        { character: '-', originalIndex: 2 },
        { character: '1', originalIndex: 3 },
      ]);
    });
  });

  describe('validatorHelpers.hasValidGroupBoundary', () => {
    it('accepts the end of the command body as a boundary', () => {
      expect(hasValidGroupBoundary('hotline', 7), 'index equal to length is valid').to.equal(true);
      expect(hasValidGroupBoundary('', 0), 'empty body is valid').to.equal(true);
      expect(hasValidGroupBoundary('hotline', 99), 'index past the end is valid').to.equal(true);
    });

    it('accepts any whitespace character as a boundary', () => {
      for (const separator of [' ', '\t', '\n', '\r', '\u00A0']) {
        expect(
          hasValidGroupBoundary(`hotline${separator}hello`, 7),
          `separator ${JSON.stringify(separator)} must be accepted`,
        ).to.equal(true);
      }
    });

    it('rejects non-whitespace characters immediately after the group name', () => {
      for (const next of ['x', '2', '-', '.']) {
        expect(
          hasValidGroupBoundary(`hotline${next} hello`, 7),
          `character ${JSON.stringify(next)} must not be treated as a boundary`,
        ).to.equal(false);
      }
    });

    it('handles index zero and negative indices', () => {
      expect(hasValidGroupBoundary(' hotline', 0), 'whitespace at index 0 is valid').to.equal(true);
      expect(hasValidGroupBoundary('hotline', 0), 'non-whitespace at index 0 is invalid').to.equal(false);
      expect(hasValidGroupBoundary('hotline', -1), 'negative index is invalid').to.equal(false);
    });
  });

  describe('validatorHelpers.ValidateAndProcessCommandBody', () => {
    const continuation = (value: string, suffix: string): string => `${value.trim()}${suffix}`;

    it('short-circuits for null, empty, and whitespace-only bodies', () => {
      let called = false;
      const spy = (value: string): string => {
        called = true;
        return value;
      };

      for (const body of [null, '', ' ', '\t\n\r ']) {
        expect(
          ValidateAndProcessCommandBody(body, spy, 'fallback'),
          `body ${JSON.stringify(body)} must be rejected`,
        ).to.equal(null);
      }
      expect(called, 'continuation must not run for invalid bodies').to.equal(false);
    });

    it('forwards arguments to the continuation and returns its result', () => {
      expect(
        ValidateAndProcessCommandBody(' hotline ', continuation, ' hotline ', '!'),
        'continuation should receive all forwarded arguments',
      ).to.equal('hotline!');
    });

    it('propagates a null result from the continuation', () => {
      expect(
        ValidateAndProcessCommandBody(' hotline ', () => null),
        'null from the continuation must be preserved',
      ).to.equal(null);
    });
  });

  describe('matchmakerHelpers.findGroupMatch', () => {
    it('matches a group name at the beginning of the body', () => {
      const match = findGroupMatch(' hotline hello', TEXTING_BOT_GROUPS);

      expect(match, 'expected a match for hotline').to.not.equal(null);
      expect(match?.group, 'original group object must be returned').to.equal(TEXTING_BOT_GROUPS[0]);
      expect(match?.messageStartIndex, 'message starts just after the whitespace boundary').to.equal(8);
      expect(match?.normalizedLength, 'normalized length of hotline is 7').to.equal(7);
    });

    it('ignores case and whitespace in both names and body', () => {
      const groups: GroupInterfaces.Group[] = [{ id: 'h1', name: '  HoT   LiNe  ' }];

      expect(
        findGroupMatch(' hot   line    hello', groups)?.group.id,
        'spacing and case must be ignored',
      ).to.equal('h1');
    });

    it('chooses the longest matching group when names overlap', () => {
      const groups: GroupInterfaces.Group[] = [
        { id: 'short', name: 'test' },
        { id: 'long', name: 'test copy' },
      ];
      const match = findGroupMatch(' test copy one', groups);

      expect(match?.group.id, 'longer normalized name should win').to.equal('long');
      expect(match?.normalizedLength, 'normalized length of test copy is 8').to.equal(8);
    });

    it('keeps the first group when normalized names tie', () => {
      const groups: GroupInterfaces.Group[] = [
        { id: 'first', name: 'Alpha' },
        { id: 'second', name: ' a l p h a ' },
      ];

      expect(findGroupMatch(' alpha hello', groups)?.group.id, 'ties should resolve to the first match').to.equal(
        'first',
      );
    });

    it('rejects partial token matches', () => {
      expect(findGroupMatch(' hotlinex hello', TEXTING_BOT_GROUPS), 'partial token must not match').to.equal(null);
      expect(findGroupMatch(' article hello', [{ id: '1', name: 'art' }]), 'art vs article').to.equal(null);
    });

    it('skips groups with empty or whitespace-only normalized names', () => {
      const groups: GroupInterfaces.Group[] = [
        { id: 'blank', name: '   ' },
        { id: 'empty', name: '' },
        { id: 'valid', name: 'Hotline' },
      ];

      expect(findGroupMatch(' hotline hi', groups)?.group.id, 'blank names must be skipped').to.equal('valid');
      expect(findGroupMatch(' hi', groups.slice(0, 2)), 'only blank names must yield null').to.equal(null);
    });

    it('returns null for an empty group list, empty body, or name longer than body', () => {
      expect(findGroupMatch(' hotline hi', []), 'no configured groups').to.equal(null);
      expect(findGroupMatch('   ', TEXTING_BOT_GROUPS), 'blank body').to.equal(null);
      expect(findGroupMatch(' hot', TEXTING_BOT_GROUPS), 'name longer than body').to.equal(null);
    });

    it('supports group names with punctuation and mixed spacing', () => {
      const groups: GroupInterfaces.Group[] = [{ id: 'g1', name: 'Team-A Ops' }];
      const match = findGroupMatch(' team-a   ops ship it', groups);

      expect(match?.group.id, 'punctuation-aware normalized match').to.equal('g1');
      expect(match?.messageStartIndex, 'index must point at the whitespace after ops').to.equal(13);
    });

    it('matches when the body ends directly after the group name', () => {
      const match = findGroupMatch('   a very   long name   ', TEXTING_BOT_GROUPS);

      expect(match?.group.id, 'longest group should match an empty message').to.equal('2');
    });
  });
});
