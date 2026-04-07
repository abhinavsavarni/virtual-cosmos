import { Application, Container, Graphics, Text } from 'pixi.js';
import { useEffect, useRef } from 'react';
import type { RemoteUser } from '../types';

type CosmosStageProps = {
  selfId: string | null;
  users: RemoteUser[];
  connectedUserIds: string[];
  proximityRadius: number;
  width: number;
  height: number;
};

const drawUser = (
  layer: Container,
  user: RemoteUser,
  isSelf: boolean,
  isConnected: boolean,
  proximityRadius: number,
) => {
  const aura = new Graphics();
  aura.circle(0, 0, proximityRadius).fill({ color: isConnected ? 0xfacc15 : 0x7dd3fc, alpha: 0.08 });
  aura.circle(0, 0, proximityRadius).stroke({ color: isConnected ? 0xfacc15 : 0x7dd3fc, alpha: 0.16, width: 2 });
  aura.x = user.position.x;
  aura.y = user.position.y;
  layer.addChild(aura);

  const body = new Graphics();
  body.circle(0, 0, isSelf ? 18 : 15).fill(user.color);
  body.circle(0, 0, isSelf ? 21 : 18).stroke({ color: isConnected ? 0xf8fafc : 0x94a3b8, width: 3 });
  body.x = user.position.x;
  body.y = user.position.y;
  layer.addChild(body);

  const label = new Text({
    text: user.name,
    style: {
      fill: '#e2e8f0',
      fontFamily: 'Avenir Next, sans-serif',
      fontSize: 13,
      fontWeight: '600',
    },
  });
  label.anchor.set(0.5, 0);
  label.x = user.position.x;
  label.y = user.position.y + 24;
  layer.addChild(label);
};

export const CosmosStage = ({
  selfId,
  users,
  connectedUserIds,
  proximityRadius,
  width,
  height,
}: CosmosStageProps) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const appRef = useRef<Application | null>(null);
  const sceneRef = useRef<Container | null>(null);

  useEffect(() => {
    let mounted = true;

    const setup = async () => {
      const app = new Application();
      await app.init({
        width,
        height,
        antialias: true,
        background: '#07111f',
        resolution: window.devicePixelRatio || 1,
      });

      if (!mounted || !hostRef.current) {
        app.destroy(true, { children: true });
        return;
      }

      const scene = new Container();
      const stars = new Graphics();

      for (let index = 0; index < 120; index += 1) {
        const x = Math.random() * width;
        const y = Math.random() * height;
        const radius = Math.random() * 2 + 0.5;
        stars.circle(x, y, radius).fill({ color: 0xe2e8f0, alpha: Math.random() * 0.6 + 0.2 });
      }

      scene.addChild(stars);
      app.stage.addChild(scene);
      hostRef.current.appendChild(app.canvas);
      appRef.current = app;
      sceneRef.current = scene;
    };

    void setup();

    return () => {
      mounted = false;
      if (appRef.current) {
        appRef.current.destroy(true, { children: true });
        appRef.current = null;
      }
      sceneRef.current = null;
    };
  }, [height, width]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) {
      return;
    }

    const preservedBackground = scene.children[0];
    scene.removeChildren();
    if (preservedBackground) {
      scene.addChild(preservedBackground);
    }

    users.forEach((user) => {
      const isSelf = user.id === selfId;
      const isConnected = isSelf || connectedUserIds.includes(user.id);
      drawUser(scene, user, isSelf, isConnected, proximityRadius);
    });
  }, [connectedUserIds, proximityRadius, selfId, users]);

  return <div ref={hostRef} className="overflow-hidden rounded-[28px] border border-white/10 bg-cosmos-deep shadow-glow" />;
};
