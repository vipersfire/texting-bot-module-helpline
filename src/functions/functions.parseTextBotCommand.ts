import { CommonInterfaces, GroupInterfaces } from "../interfaces";
import { parsedTxtOutput } from "../wrapers";


export const parseTextBotCommand = (
  rawInput: string,
  groups: GroupInterfaces.Group[],
): CommonInterfaces.ParseTextBotCommandOutput | null => {

  if (typeof rawInput !== 'string' || !Array.isArray(groups)) {
    return null;
  }

  return parsedTxtOutput(rawInput, groups);
};