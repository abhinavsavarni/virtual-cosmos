export const config = {
  port: Number(process.env.PORT ?? 3001),
  clientUrl: process.env.CLIENT_URL ?? 'http://localhost:5173',
  proximityRadius: Number(process.env.PROXIMITY_RADIUS ?? 140),
  worldWidth: Number(process.env.WORLD_WIDTH ?? 960),
  worldHeight: Number(process.env.WORLD_HEIGHT ?? 640),
  mongoUri: process.env.MONGO_URI ?? '',
};
