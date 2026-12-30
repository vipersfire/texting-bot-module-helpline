import { expect } from 'chai';
import { describe, it } from 'mocha';

import { GroupInterfaces } from '../src/interfaces';
import { parsedTxtOutput } from '../src/wrapers';
import { parsedTxtOutput as parsedTxtOutputDirect } from '../src/wrapers/wrapers.parsedTxtOutput';

import { TEXTING_BOT_GROUPS } from './data';

describe('wrapers domain', () => {
  describe('parsedTxtOutput', () => {
    it('is re-exported unchanged by the wrapers barrel', () => {
      expect(parsedTxtOutput, 'barrel export must match the direct export').to.equal(parsedTxtOutputDirect);
    });

    it('extracts the command body, matches the group, and returns the message', () => {
      expect(parsedTxtOutput('txt hotline hello there', TEXTING_BOT_GROUPS), 'full happy path').to.deep.equal({
        groupId: '1',
        messageToSend: 'hello there',
      });
    });

    it('returns null at the prefix-extraction stage', () => {
      for (const input of ['', '   ', 'hotline hello', 'txting hotline hello', 'tx hotline hello']) {
        expect(parsedTxtOutput(input, TEXTING_BOT_GROUPS), `invalid raw input ${JSON.stringify(input)}`).to.equal(null);
      }
    });

    it('returns null at the blank-body validation stage', () => {
      for (const input of ['txt', 'TXT', 'txt   ', '\tTXT\n \t']) {
        expect(parsedTxtOutput(input, TEXTING_BOT_GROUPS), `empty body ${JSON.stringify(input)}`).to.equal(null);
      }
    });

    it('returns null at the group-matching stage', () => {
      expect(parsedTxtOutput('txt unknown hello', TEXTING_BOT_GROUPS), 'no group matches').to.equal(null);
      expect(parsedTxtOutput('txt hotlinex hello', TEXTING_BOT_GROUPS), 'partial token match').to.equal(null);
      expect(parsedTxtOutput('txt hotline hi', []), 'no configured groups').to.equal(null);
    });

    it('trims only the outer whitespace of the message payload', () => {
      expect(
        parsedTxtOutput('txt hotline    spaced   message   ', TEXTING_BOT_GROUPS),
        'inner whitespace must be preserved',
      ).to.deep.equal({ groupId: '1', messageToSend: 'spaced   message' });
    });

    it('allows an empty message when the command ends at the group name', () => {
      expect(parsedTxtOutput('txt hotline', TEXTING_BOT_GROUPS), 'bare group command').to.deep.equal({
        groupId: '1',
        messageToSend: '',
      });
    });

    it('prefers the longest matching group name', () => {
      const groups: GroupInterfaces.Group[] = [
        { id: 'short', name: 'test' },
        { id: 'long', name: 'test copy' },
      ];

      expect(parsedTxtOutput('txt test copy payload', groups), 'longest match wins').to.deep.equal({
        groupId: 'long',
        messageToSend: 'payload',
      });
    });

    it('orchestrates case-insensitive prefix and group matching with tabs and newlines', () => {
      expect(
        parsedTxtOutput('\tTXT\thotline\thello\nworld\t', TEXTING_BOT_GROUPS),
        'whitespace normalization must not alter the message body',
      ).to.deep.equal({ groupId: '1', messageToSend: 'hello\nworld' });
    });
  });
});
