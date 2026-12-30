import {ConfigConstants} from '../constants';
import { CommonInterfaces, GroupInterfaces } from '../interfaces';

/**
 * Strips the case-insensitive `txt` command prefix from a raw message.
 *
 * @param rawInput - Raw command string supplied by the user.
 * @returns The command body after the prefix, or `null` when the input is
 * empty, not a string, or lacks a valid prefix.
 */
export const extractCommandBody = (rawInput: string): string | null => {
    if(!rawInput || typeof rawInput !== 'string') {
        return null;
    }
    
  const trimmedInput = rawInput.trimStart();
  const prefixPattern = new RegExp(`^${ConfigConstants.TEXT_COMMAND_PREFIX}(?=\\s|$)`, 'i');
  const prefixMatch = trimmedInput.match(prefixPattern);

  if (!prefixMatch) {
    return null;
  }

  return trimmedInput.slice(prefixMatch[0].length);
};

/**
 * Builds the final parse result from a validated command body and group match.
 *
 * @param commandBody - Command body with the `txt` prefix already removed.
 * @param match - The winning group match, including the message start index.
 * @returns The matched group's id together with the trimmed message to send,
 * or `null` per the declared contract (currently never returned directly).
 */
export const processCommandBody = (commandBody: string, match: GroupInterfaces.GroupMatch): CommonInterfaces.ParseTextBotCommandOutput | null => {

    const rawMessage = commandBody.slice(match.messageStartIndex);
    const messageToSend = rawMessage.trim();

    return {
        groupId: match.group.id,
        messageToSend,
    };
}