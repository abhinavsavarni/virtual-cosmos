export const buildRoomId = (ids: string[]) => ids.slice().sort().join(':');
