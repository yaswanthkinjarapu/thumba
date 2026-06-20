export enum Sender {
  User = 'user',
  Model = 'model',
}

export interface Message {
  id: string;
  sender: Sender;
  text: string;
  imageUrl?: string;
}

export interface HistoryListItem {
  id:string;
  title: string;
  timestamp: number;
}
