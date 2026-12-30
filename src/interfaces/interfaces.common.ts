export interface ParseTextBotCommandOutput {
  groupId: string;
  messageToSend: string;
}

export interface NormalizedCharacter {
  character: string;
  originalIndex: number;
}