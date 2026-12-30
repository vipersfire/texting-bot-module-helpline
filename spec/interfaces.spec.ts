import { expect } from 'chai';
import { describe, it } from 'mocha';

import { processCommandBody } from '../src/helpers/helpers.command';
import { buildNormalizedCharacters } from '../src/helpers/helpers.common';
import { findGroupMatch } from '../src/helpers/helpers.matchmaker';
import { CommonInterfaces, GroupInterfaces } from '../src/interfaces';

import { TEXTING_BOT_GROUPS } from './data';

describe('interfaces domain', () => {
  it('describes a Group with string id and name', () => {
    const group: GroupInterfaces.Group = { id: 'g1', name: 'Hotline' };

    expect(group, 'Group fixture must expose id and name').to.have.all.keys('id', 'name');
    expect(group.id, 'Group.id').to.be.a('string');
    expect(group.name, 'Group.name').to.be.a('string');
  });

  it('describes a ParseTextBotCommandOutput produced by processCommandBody', () => {
    const body = ' hotline hello';
    const match = findGroupMatch(body, TEXTING_BOT_GROUPS);
    expect(match, 'fixture requires a valid match').to.not.equal(null);

    const output: CommonInterfaces.ParseTextBotCommandOutput | null = processCommandBody(body, match!);
    expect(output, 'output must conform to ParseTextBotCommandOutput').to.have.all.keys('groupId', 'messageToSend');
    expect(output?.groupId, 'groupId must be a string').to.be.a('string');
    expect(output?.messageToSend, 'messageToSend must be a string').to.be.a('string');
    expect(output, 'output values must match the fixture').to.deep.equal({ groupId: '1', messageToSend: 'hello' });
  });

  it('describes a NormalizedCharacter produced by buildNormalizedCharacters', () => {
    const characters: CommonInterfaces.NormalizedCharacter[] = buildNormalizedCharacters('A b');

    expect(characters, 'NormalizedCharacter list').to.deep.equal([
      { character: 'a', originalIndex: 0 },
      { character: 'b', originalIndex: 2 },
    ]);
    for (const entry of characters) {
      expect(entry, 'each entry must have character and originalIndex').to.have.all.keys('character', 'originalIndex');
      expect(entry.character, 'character must be a string').to.be.a('string');
      expect(entry.originalIndex, 'originalIndex must be a number').to.be.a('number');
    }
  });

  it('describes a GroupMatch produced by findGroupMatch', () => {
    const body = ' hotline hello';
    const match: GroupInterfaces.GroupMatch | null = findGroupMatch(body, TEXTING_BOT_GROUPS);

    expect(match, 'GroupMatch must be returned for a matching body').to.not.equal(null);
    expect(match, 'GroupMatch must expose group, messageStartIndex, and normalizedLength').to.have.all.keys(
      'group',
      'messageStartIndex',
      'normalizedLength',
    );
    expect(match?.group, 'group must satisfy Group').to.equal(TEXTING_BOT_GROUPS[0]);
    expect(match?.messageStartIndex, 'messageStartIndex must be a number').to.be.a('number');
    expect(match?.normalizedLength, 'normalizedLength must be a number').to.be.a('number');
  });
});
