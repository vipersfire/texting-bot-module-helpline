import { commandHelpers, validatorHelpers } from "../helpers";
import { findGroupMatch } from "../helpers/helpers.matchmaker";
import { CommonInterfaces, GroupInterfaces } from "../interfaces";

/**
 * Orchestrates parsing of a `txt` command into a group id and message payload.
 *
 * @param rawInput - Full raw command string (e.g. `txt hotline hello`).
 * @param groups - Configured groups eligible to receive the message.
 * @returns The target group id and message to send, or `null` when parsing fails.
 */
export const parsedTxtOutput = (
  rawInput: string,
  groups: GroupInterfaces.Group[],
): CommonInterfaces.ParseTextBotCommandOutput | null => {
  const commandBody = commandHelpers.extractCommandBody(rawInput);
  return validatorHelpers.ValidateAndProcessCommandBody(commandBody, () => {

    const match = findGroupMatch(commandBody as string, groups);
    if (!match) {
        return null;
    }

    return commandHelpers.processCommandBody(commandBody as string, match);
  });
};