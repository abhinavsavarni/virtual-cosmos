import type { Position } from '../types';

export const distanceBetween = (first: Position, second: Position) =>
  Math.hypot(first.x - second.x, first.y - second.y);
