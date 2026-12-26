import Phaser from 'phaser';
import { BattleCanvasScene } from './game/BattleCanvasScene';
import { GameController } from './game/GameController';
import { UIRenderer } from './ui/UIRenderer';

// Expose bundled Phaser on globalThis so preview/debug tools can inspect Phaser.Scene reliably
const g = globalThis as typeof globalThis & { Phaser?: typeof Phaser };
if (!g.Phaser) {
  g.Phaser = Phaser;
}

async function bootstrap(): Promise<void> {
  const container = document.getElementById('game-container');
  const uiRoot = document.getElementById('ui-root');
  if (!container || !uiRoot) return;

  const controller = new GameController();
  await controller.init();

  const battleScene = new BattleCanvasScene(() => {
    controller.attachScene(battleScene);
  });

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: container,
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#080d18',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [battleScene],
  };

  const phaserGame = new Phaser.Game(config);

  // Handle WebGL context loss gracefully
  phaserGame.canvas?.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault();
  });

  new UIRenderer(uiRoot, controller);
}

void bootstrap();
