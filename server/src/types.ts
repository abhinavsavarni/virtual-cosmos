export type Position = {
  x: number;
  y: number;
};

export type UserState = {
  id: string;
  name: string;
  color: string;
  position: Position;
  activeConnections: string[];
};

export type ChatMessage = {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt: string;
};
