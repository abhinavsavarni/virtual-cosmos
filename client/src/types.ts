export type Position = {
  x: number;
  y: number;
};

export type RemoteUser = {
  id: string;
  name: string;
  color: string;
  position: Position;
};

export type PresencePayload = {
  selfId: string;
  proximityRadius: number;
  users: RemoteUser[];
};

export type ConnectionChangePayload = {
  connectedUserIds: string[];
};

export type ChatMessage = {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt: string;
};
