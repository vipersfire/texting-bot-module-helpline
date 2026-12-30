import {GroupInterfaces} from '../interfaces';

import {buildNormalizedCharacters, normalizeForMatch} from './helpers.common';
import {hasValidGroupBoundary} from './helpers.validator';

/**
 * Finds the configured group that best matches the beginning of a command body.
 *
 * @param commandBody - Command text with the `txt` prefix already removed.
 * @param groups - Configured groups to test against the command body; malformed
 * entries are skipped.
 * @returns The winning group with its message start index and normalized length,
 * or `null` if no group matches or the collection is not an array.
 */
export const findGroupMatch = (commandBody: string, groups: GroupInterfaces.Group[]): GroupInterfaces.GroupMatch | null => {
  if (!Array.isArray(groups)) {
    return null;
  }

  const normalizedBodyCharacters = buildNormalizedCharacters(commandBody);
  const normalizedBody = normalizedBodyCharacters.map((entry) => entry.character).join('');

  let bestMatch: GroupInterfaces.GroupMatch | null = null;

  for (const group of groups) {
    if (!group || typeof group.name !== 'string') {
      continue;
    }

    const normalizedGroupName = normalizeForMatch(group.name);
    if (normalizedGroupName.length === 0) {
      continue;
    }

    if (!normalizedBody.startsWith(normalizedGroupName)) {
      continue;
    }

    const lastMatchedCharacter = normalizedBodyCharacters[normalizedGroupName.length - 1];
    const messageStartIndex = lastMatchedCharacter ? lastMatchedCharacter.originalIndex + 1 : 0;

    if (!hasValidGroupBoundary(commandBody, messageStartIndex)) {
      continue;
    }

    if (bestMatch === null || normalizedGroupName.length > bestMatch.normalizedLength) {
      bestMatch = {
        group,
        messageStartIndex,
        normalizedLength: normalizedGroupName.length,
      };
    }
  }

  return bestMatch;
};