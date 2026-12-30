import {CommonInterfaces} from '../interfaces';

/**
 * Normalizes a string for case- and whitespace-insensitive comparison.
 *
 * @param value - Raw group name or command text to normalize.
 * @returns The lowercased, whitespace-free string.
 */
export const normalizeForMatch = (value: string): string => value.toLowerCase().replace(/\s+/g, '');

/**
 * Maps the non-whitespace characters of a string back to their source indices.
 *
 * @param value - Command body to index (typically the text after `txt`).
 * @returns Lowercased non-whitespace characters paired with original indices.
 */
export const buildNormalizedCharacters = (value: string): CommonInterfaces.NormalizedCharacter[] => {
  const normalizedCharacters: CommonInterfaces.NormalizedCharacter[] = [];

  for (let index = 0; index < value.length; index += 1) {
    const character = value[index];
    if (/\s/.test(character)) {
      continue;
    }

    normalizedCharacters.push({
      character: character.toLowerCase(),
      originalIndex: index,
    });
  }

  return normalizedCharacters;
};