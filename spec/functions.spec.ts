import { expect } from 'chai';
import { describe, it } from 'mocha';

import { parseTextBotCommand } from '../src';
import { parseTextBotCommand as parseTextBotCommandDirect } from '../src/functions';
import { parseTextBotCommand as parseTextBotCommandModule } from '../src/functions/functions.parseTextBotCommand';
import { GroupInterfaces } from '../src/interfaces';

import { TEXTING_BOT_GROUPS } from './data';

describe('functions domain', () => {
  describe('parseTextBotCommand', () => {
    it('exposes the same function through src, functions, and module exports', () => {
      expect(parseTextBotCommand, 'src barrel export').to.equal(parseTextBotCommandDirect);
      expect(parseTextBotCommand, 'functions barrel export').to.equal(parseTextBotCommandModule);
    });

    describe('valid commands', () => {
      it('finds the correct group and message for each configured group', () => {
        expect(parseTextBotCommand('txt hotline foo', TEXTING_BOT_GROUPS), 'Hotline').to.deep.equal({
          groupId: '1',
          messageToSend: 'foo',
        });
        expect(parseTextBotCommand('txt SaRt hello there', TEXTING_BOT_GROUPS), 'saRT').to.deep.equal({
          groupId: 'a',
          messageToSend: 'hello there',
        });
        expect(parseTextBotCommand('txt a very long name ping', TEXTING_BOT_GROUPS), 'A very long Name').to.deep.equal(
          {
            groupId: '2',
            messageToSend: 'ping',
          },
        );
      });

      it('matches prefix and group names case-insensitively', () => {
        for (const input of ['txt HOTLINE foo', 'TXT Hotline foo', 'TxT hOtLiNe foo']) {
          expect(parseTextBotCommand(input, TEXTING_BOT_GROUPS), `case variant ${input}`).to.deep.equal({
            groupId: '1',
            messageToSend: 'foo',
          });
        }
      });

      it('ignores extra whitespace around and within the matched group name', () => {
        const groups: GroupInterfaces.Group[] = [{ id: 'h1', name: 'hotline 1' }, ...TEXTING_BOT_GROUPS];

        expect(parseTextBotCommand('txt   hotline  1  Hello,  world!', groups), 'extra spaces in name and body').to.deep.equal({
          groupId: 'h1',
          messageToSend: 'Hello,  world!',
        });
        expect(parseTextBotCommand('txt   hot   line    hello', TEXTING_BOT_GROUPS), 'split group name').to.deep.equal({
          groupId: '1',
          messageToSend: 'hello',
        });
        expect(parseTextBotCommand('\tTXT\thotline\thello\nworld\t', TEXTING_BOT_GROUPS), 'tabs and newlines').to.deep.equal({
          groupId: '1',
          messageToSend: 'hello\nworld',
        });
      });

      it('handles unicode whitespace around the command and group name', () => {
        expect(
          parseTextBotCommand('\u2003TXT\u00A0hot\u2003line\u00A0hello\u00A0world\u2003', TEXTING_BOT_GROUPS),
          'unicode whitespace separators should behave like spaces',
        ).to.deep.equal({ groupId: '1', messageToSend: 'hello\u00A0world' });
      });

      it('chooses the longest matching group when group names overlap', () => {
        const groups: GroupInterfaces.Group[] = [
          { id: 'short', name: 'test' },
          { id: 'long', name: 'test copy' },
          { id: 'longer', name: 'test copy now' },
        ];

        expect(parseTextBotCommand('txt test copy hello', groups), 'test copy beats test').to.deep.equal({
          groupId: 'long',
          messageToSend: 'hello',
        });
        expect(parseTextBotCommand('txt test copy now hello', groups), 'longest name wins').to.deep.equal({
          groupId: 'longer',
          messageToSend: 'hello',
        });
      });

      it('keeps the first group when two normalized names are identical', () => {
        const groups: GroupInterfaces.Group[] = [
          { id: 'first', name: 'Hotline' },
          { id: 'second', name: ' h o t l i n e ' },
        ];

        expect(parseTextBotCommand('txt hotline hi', groups), 'first duplicate should win').to.deep.equal({
          groupId: 'first',
          messageToSend: 'hi',
        });
      });

      it('allows an empty message when the command ends at the group name', () => {
        expect(parseTextBotCommand('txt hotline', TEXTING_BOT_GROUPS), 'bare group name').to.deep.equal({
          groupId: '1',
          messageToSend: '',
        });
        expect(parseTextBotCommand('txt   a very   long name   ', TEXTING_BOT_GROUPS), 'padded group name').to.deep.equal({
          groupId: '2',
          messageToSend: '',
        });
      });

      it('trims only leading and trailing whitespace from the message body', () => {
        expect(
          parseTextBotCommand('txt hotline    spaced   message   ', TEXTING_BOT_GROUPS),
          'interior spacing must remain unchanged',
        ).to.deep.equal({ groupId: '1', messageToSend: 'spaced   message' });
      });

      it('preserves punctuation, special characters, and nested command text', () => {
        expect(
          parseTextBotCommand('txt hotline  Hello,   world!  @#$', TEXTING_BOT_GROUPS),
          'special characters must be preserved',
        ).to.deep.equal({ groupId: '1', messageToSend: 'Hello,   world!  @#$' });
        expect(
          parseTextBotCommand('txt hotline txt hotline', TEXTING_BOT_GROUPS),
          'message containing prefix and group name',
        ).to.deep.equal({ groupId: '1', messageToSend: 'txt hotline' });
      });

      it('handles group names containing punctuation', () => {
        const groups: GroupInterfaces.Group[] = [{ id: 'g1', name: 'Team-A Ops' }];

        expect(parseTextBotCommand('txt team-a   ops ship it', groups), 'spaced punctuation name').to.deep.equal({
          groupId: 'g1',
          messageToSend: 'ship it',
        });
        expect(parseTextBotCommand('txt TEAM-AOPS now', groups), 'spacing removed in input').to.deep.equal({
          groupId: 'g1',
          messageToSend: 'now',
        });
        expect(parseTextBotCommand('txt teamaops now', groups), 'missing hyphen must not match').to.equal(null);
      });

      it('uses the original group id from the matched group', () => {
        const groups: GroupInterfaces.Group[] = [
          { id: 'custom-id', name: ' Hotline ' },
          { id: 'other', name: 'other' },
        ];

        expect(parseTextBotCommand('txt hotline hi', groups), 'id must come from config, not the name').to.deep.equal({
          groupId: 'custom-id',
          messageToSend: 'hi',
        });
      });

      it('preserves long message bodies without truncation', () => {
        const longMessage = 'x'.repeat(10000);

        expect(parseTextBotCommand(`txt hotline ${longMessage}`, TEXTING_BOT_GROUPS), 'long payload').to.deep.equal({
          groupId: '1',
          messageToSend: longMessage,
        });
      });

      it('skips groups with empty or whitespace-only names', () => {
        const groups: GroupInterfaces.Group[] = [
          { id: 'blank', name: '   ' },
          { id: 'empty', name: '' },
          { id: 'valid', name: 'Hotline' },
        ];

        expect(parseTextBotCommand('txt hotline hi', groups), 'blank config names are ignored').to.deep.equal({
          groupId: 'valid',
          messageToSend: 'hi',
        });
      });
    });

    describe('invalid commands and inputs', () => {
      it('returns null when no group matches', () => {
        expect(parseTextBotCommand('txt unknown hello', TEXTING_BOT_GROUPS), 'unknown group').to.equal(null);
        expect(parseTextBotCommand('txt hotlinex hello', TEXTING_BOT_GROUPS), 'partial token').to.equal(null);
        expect(parseTextBotCommand('txt article hello', [{ id: '1', name: 'art' }]), 'art vs article').to.equal(null);
        expect(parseTextBotCommand('txt hot', TEXTING_BOT_GROUPS), 'truncated group name').to.equal(null);
      });

      it('returns null when the command prefix is missing or malformed', () => {
        const invalidInputs = [
          'hotline hello',
          'txting hotline hello',
          'tx hotline hello',
          'text hotline hello',
          'txthotline hello',
          'txt-hotline hello',
          'hello txt hotline',
        ];
        for (const input of invalidInputs) {
          expect(parseTextBotCommand(input, TEXTING_BOT_GROUPS), `malformed prefix ${JSON.stringify(input)}`).to.equal(
            null,
          );
        }
      });

      it('returns null for empty, blank, or prefix-only input', () => {
        const invalidInputs = ['', '   ', '\t\n ', 'txt', 'TXT', 'txt   ', '\tTXT\n \t'];
        for (const input of invalidInputs) {
          expect(parseTextBotCommand(input, TEXTING_BOT_GROUPS), `empty command ${JSON.stringify(input)}`).to.equal(
            null,
          );
        }
      });

      it('returns null for non-string rawInput values', () => {
        const invalidInputs = [null, undefined, 0, 42, true, false, {}, [], ['txt hotline hi']];
        for (const input of invalidInputs) {
          expect(
            parseTextBotCommand(input as unknown as string, TEXTING_BOT_GROUPS),
            `invalid rawInput ${String(input)}`,
          ).to.equal(null);
        }
      });

      it('returns null when groups is missing or not an array', () => {
        const invalidGroups = [null, undefined, 'hotline', 42, true, { 0: { id: '1', name: 'Hotline' } }];
        for (const groups of invalidGroups) {
          expect(
            parseTextBotCommand('txt hotline hi', groups as unknown as GroupInterfaces.Group[]),
            `invalid groups ${String(groups)}`,
          ).to.equal(null);
        }
      });

      it('returns null when the group list is empty or contains only blank names', () => {
        expect(parseTextBotCommand('txt hotline hi', []), 'empty group list').to.equal(null);
        expect(
          parseTextBotCommand('txt hi', [
            { id: '1', name: '' },
            { id: '2', name: '  \t ' },
          ]),
          'only blank group names',
        ).to.equal(null);
      });

      it('skips malformed group entries without throwing when valid groups follow', () => {
        const malformedEntries = [
          null,
          undefined,
          42,
          'hotline',
          {},
          { id: '1' },
          { id: '1', name: null },
          { id: '1', name: 42 },
        ];
        const groups = [...malformedEntries, { id: 'valid', name: 'Hotline' }] as unknown as GroupInterfaces.Group[];

        expect(
          parseTextBotCommand('txt hotline hi', groups),
          'malformed group entries must be ignored so the valid group still matches',
        ).to.deep.equal({ groupId: 'valid', messageToSend: 'hi' });
      });

      it('returns null when every group entry is malformed', () => {
        const groups = [null, undefined, 42, 'hotline', {}, { id: '1' }, { id: '2', name: 42 }] as unknown as GroupInterfaces.Group[];

        expect(parseTextBotCommand('txt hotline hi', groups), 'no usable group names').to.equal(null);
      });
    });
  });
});
