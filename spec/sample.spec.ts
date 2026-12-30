import { expect } from 'chai';
import { describe } from 'mocha';

import { parseTextBotCommand } from '../src';
import { GroupInterfaces } from '../src/interfaces';

import { TEXTING_BOT_GROUPS } from './data';

describe('parseTextBotCommand', () => {
  it('finds the correct message and group', () => {
    expect(parseTextBotCommand('txt hotline foo', TEXTING_BOT_GROUPS)).to.deep.equal({
      groupId: '1',
      messageToSend: 'foo',
    });
  });

  it('matches group names case-insensitively', () => {
    expect(parseTextBotCommand('txt HOTLINE foo', TEXTING_BOT_GROUPS)).to.deep.equal({
      groupId: '1',
      messageToSend: 'foo',
    });

    expect(parseTextBotCommand('txt SaRt hello there', TEXTING_BOT_GROUPS)).to.deep.equal({
      groupId: 'a',
      messageToSend: 'hello there',
    });
  });

  it('ignores extra whitespace around and within the matched group name', () => {
    const groups: GroupInterfaces.Group[] = [{ id: 'h1', name: 'hotline 1' }, ...TEXTING_BOT_GROUPS];

    expect(parseTextBotCommand('txt   hotline  1  Hello,  world!', groups)).to.deep.equal({
      groupId: 'h1',
      messageToSend: 'Hello,  world!',
    });

    expect(parseTextBotCommand('txt   hot   line    hello', TEXTING_BOT_GROUPS)).to.deep.equal({
      groupId: '1',
      messageToSend: 'hello',
    });
  });

  it('chooses the longest matching group when group names overlap', () => {
    const groups: GroupInterfaces.Group[] = [
      { id: 'short', name: 'test' },
      { id: 'long', name: 'test copy' },
    ];

    expect(parseTextBotCommand('txt test copy one', groups)).to.deep.equal({
      groupId: 'long',
      messageToSend: 'one',
    });
  });

  it('trims only leading and trailing whitespace from the message body', () => {
    expect(
      parseTextBotCommand('txt hotline    spaced   message   ', TEXTING_BOT_GROUPS),
    ).to.deep.equal({
      groupId: '1',
      messageToSend: 'spaced   message',
    });
  });

  it('allows an empty message when the command ends at the group name', () => {
    expect(parseTextBotCommand('txt hotline', TEXTING_BOT_GROUPS)).to.deep.equal({
      groupId: '1',
      messageToSend: '',
    });

    expect(parseTextBotCommand('txt   a very   long name   ', TEXTING_BOT_GROUPS)).to.deep.equal({
      groupId: '2',
      messageToSend: '',
    });
  });

  it('returns null when no group matches', () => {
    expect(parseTextBotCommand('txt unknown hello', TEXTING_BOT_GROUPS)).to.equal(null);
    expect(parseTextBotCommand('txt hotlinex hello', TEXTING_BOT_GROUPS)).to.equal(null);
  });

  it('returns null when the command prefix is missing or malformed', () => {
    expect(parseTextBotCommand('hotline hello', TEXTING_BOT_GROUPS)).to.equal(null);
    expect(parseTextBotCommand('txting hotline hello', TEXTING_BOT_GROUPS)).to.equal(null);
    expect(parseTextBotCommand('tx hotline hello', TEXTING_BOT_GROUPS)).to.equal(null);
  });

  it('returns null for empty or invalid input', () => {
    expect(parseTextBotCommand('', TEXTING_BOT_GROUPS)).to.equal(null);
    expect(parseTextBotCommand('   ', TEXTING_BOT_GROUPS)).to.equal(null);
    expect(parseTextBotCommand('txt', TEXTING_BOT_GROUPS)).to.equal(null);
    expect(parseTextBotCommand('txt   ', TEXTING_BOT_GROUPS)).to.equal(null);
    expect(parseTextBotCommand(null as unknown as string, TEXTING_BOT_GROUPS)).to.equal(null);
  });

  it('returns null when groups input is invalid', () => {
    expect(parseTextBotCommand('txt hotline hi', null as unknown as GroupInterfaces.Group[])).to.equal(null);
  });

  it('does not match a group when the command body is only a partial token match', () => {
    const groups: GroupInterfaces.Group[] = [{ id: '1', name: 'art' }];

    expect(parseTextBotCommand('txt article hello', groups)).to.equal(null);
  });

  it('handles groups with punctuation and mixed spacing in names', () => {
    const groups: GroupInterfaces.Group[] = [{ id: 'g1', name: 'Team-A Ops' }];

    expect(parseTextBotCommand('txt team-a   ops ship it', groups)).to.deep.equal({
      groupId: 'g1',
      messageToSend: 'ship it',
    });
    expect(parseTextBotCommand('txt TEAM-AOPS now', groups)).to.deep.equal({
      groupId: 'g1',
      messageToSend: 'now',
    });
    expect(parseTextBotCommand('txt teamaops now', groups)).to.equal(null);
  });

  it('uses the original group id from the matched group', () => {
    const groups: GroupInterfaces.Group[] = [
      { id: 'custom-id', name: ' Hotline ' },
      { id: 'other', name: 'other' },
    ];

    expect(parseTextBotCommand('txt hotline hi', groups)).to.deep.equal({
      groupId: 'custom-id',
      messageToSend: 'hi',
    });
  });

  it('preserves message content except outer whitespace', () => {
    expect(
      parseTextBotCommand('txt hotline  Hello,   world!  @#$', TEXTING_BOT_GROUPS),
    ).to.deep.equal({
      groupId: '1',
      messageToSend: 'Hello,   world!  @#$',
    });
  });

  it('handles tabs and newlines around the command', () => {
    expect(parseTextBotCommand('\tTXT\thotline\thello\nworld\t', TEXTING_BOT_GROUPS)).to.deep.equal(
      {
        groupId: '1',
        messageToSend: 'hello\nworld',
      },
    );
  });

  it('matches when group name in config has extra spacing', () => {
    const groups: GroupInterfaces.Group[] = [{ id: 'x', name: '  Hot   Line  ' }];

    expect(parseTextBotCommand('txt hotline ping', groups)).to.deep.equal({
      groupId: 'x',
      messageToSend: 'ping',
    });
  });
});
