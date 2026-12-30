export interface Group {
  name: string;
  id: string;
}

export interface GroupMatch {
  group: Group;
  messageStartIndex: number;
  normalizedLength: number;
}