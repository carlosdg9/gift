import { THEMES } from '../data/themes';
import type { RecipientConfig, RGB, ThemePalette } from '../types';

export const TIMELINE_DURATION = 30.0; // seconds
export const SPIN_DEG_PER_SEC = 24.0;  // continuous Y-axis spin speed

type NodeKind =
  | 'trunk'
  | 'ground'
  | 'foliage'
  | 'letter'
  | 'garland'
  | 'ornament'
  | 'star'
  | 'gift';

interface TreeNode3D {
  kind: NodeKind;
  x: number;
  y: number;
  z: number;
  char: string;
  color: RGB;
  revealOrder: number;
  emissive: number;
  phase: number;
  scaleBoost: number;
  normalAngle: number;
}

interface ProjectedItem {
  sx: number;
  sy: number;
  depthZ: number;
  char: string;
  r: number;
  g: number;
  b: number;
  alpha: number;
  emissive: number;
  scaleBoost: number;
  cellIdx: number;
}

interface SnowParticle {
  x: number;
  y: number;
  z: number;
  speed: number;
  driftFreq: number;
  phase: number;
  char: string;
}

interface WoodchipSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  text: string;
  isLabel?: boolean;
}

// Natural comic munching timeline for our Polish Bóbr sitting beside the Christmas tree:
// Frame 0: wide open buck teeth, Frame 1: CHOMP!, Frame 2: puffed chewing cheeks, Frame 3: goofy grin
const BOBR_CYCLE: readonly { frame: number; dur: number; chomp?: boolean }[] = [
  { frame: 0, dur: 0.56 },
  { frame: 1, dur: 0.36, chomp: true },
  { frame: 2, dur: 0.42 },
  { frame: 1, dur: 0.3, chomp: true },
  { frame: 2, dur: 0.44 },
  { frame: 3, dur: 0.96 },
];
const BOBR_CYCLE_TOTAL = BOBR_CYCLE.reduce((acc, s) => acc + s.dur, 0);

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function ramp(t: number, start: number, end: number): number {
  if (end <= start) return t >= end ? 1 : 0;
  return clamp((t - start) / (end - start), 0, 1);
}

function easeOutCubic(x: number): number {
  const c = clamp(x, 0, 1);
  return 1 - Math.pow(1 - c, 3);
}

function easeOutBack(x: number): number {
  const c = clamp(x, 0, 1);
  const k1 = 1.70158;
  const k3 = k1 + 1;
  return 1 + k3 * Math.pow(c - 1, 3) + k1 * Math.pow(c - 1, 2);
}

function lerpColor(a: RGB, b: RGB, t: number): RGB {
  const k = clamp(t, 0, 1);
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k),
  ];
}

function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DENSITY_CHARS = ['#', '@', '%', '*', '+', 'o', '.'] as const;
const SNOW_CHARS = ['o', '.', '0', '*'] as const;

export interface EngineTickCallback {
  (elapsedSeconds: number, durationSeconds: number): void;
}

export class AsciiTreeEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;

  private readonly sceneCanvas: HTMLCanvasElement;
  private readonly sceneCtx: CanvasRenderingContext2D;
  private readonly bloomCanvasA: HTMLCanvasElement;
  private readonly bloomCtxA: CanvasRenderingContext2D;
  private readonly bloomCanvasB: HTMLCanvasElement;
  private readonly bloomCtxB: CanvasRenderingContext2D;

  private readonly glowSpriteCache = new Map<string, HTMLCanvasElement>();

  private config: RecipientConfig;
  private palette: ThemePalette;
  private nodes: TreeNode3D[] = [];
  private projectedPool: ProjectedItem[] = [];
  private snow: SnowParticle[] = [];
  private zGrid = new Float32Array(1);
  private zGridCols = 1;
  private zGridRows = 1;

  // Adorable Polish Bóbr in a Santa hat munching a pine branch beside the tree trunk!
  private bobrSheet: HTMLImageElement | null = null;
  private bobrReady = false;
  private bobrClock = 0;
  private bobrLastStep = -1;
  private bobrBounce = 0;
  private bobrHitBox = { x: 0, y: 0, w: 0, h: 0 };
  private woodchips: WoodchipSpark[] = [];

  private width = 1;
  private height = 1;
  private dpr = 1;
  private baseFontSize = 12;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private elapsed = 0;
  private visualElapsed = 0;
  private rotationRad = -0.35;
  private dragVelocity = 0;
  private timelinePaused = false;
  private isDragging = false;
  private lastPointerX = 0;

  public setTimelinePaused(paused: boolean): void {
    this.timelinePaused = paused;
  }

  private resizeObserver: ResizeObserver | null = null;
  private onTick?: EngineTickCallback;

  constructor(
    canvas: HTMLCanvasElement,
    initialConfig: RecipientConfig,
    onTick?: EngineTickCallback,
  ) {
    this.canvas = canvas;
    const mainCtx = canvas.getContext('2d', { alpha: false });
    if (!mainCtx) {
      throw new Error('Canvas 2D context unavailable');
    }
    this.ctx = mainCtx;

    this.sceneCanvas = document.createElement('canvas');
    this.sceneCtx = this.sceneCanvas.getContext('2d')!;

    this.bloomCanvasA = document.createElement('canvas');
    this.bloomCtxA = this.bloomCanvasA.getContext('2d')!;

    this.bloomCanvasB = document.createElement('canvas');
    this.bloomCtxB = this.bloomCanvasB.getContext('2d')!;

    this.config = initialConfig;
    this.palette = THEMES[initialConfig.theme] ?? THEMES.classic;
    this.onTick = onTick;

    this.initSnow();
    this.loadBobrSprite();
    this.rebuildSceneGeometry();
    this.bindInteractions();
    this.setupResizeHandling();
  }

  private loadBobrSprite(): void {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      this.bobrReady = true;
    };
    img.src = './bobr-munch.png';
    this.bobrSheet = img;
  }

  public updateConfig(nextConfig: RecipientConfig, restartAnimation = false): void {
    this.config = nextConfig;
    this.palette = THEMES[nextConfig.theme] ?? THEMES.classic;
    this.glowSpriteCache.clear();
    this.rebuildSceneGeometry();
    if (restartAnimation) {
      this.replay();
    }
  }

  public replay(): void {
    this.elapsed = 0;
    this.visualElapsed = 0;
    this.bobrClock = 0;
    this.bobrLastStep = -1;
    this.bobrBounce = 0;
    this.woodchips = [];
    this.rotationRad = -0.35;
    this.dragVelocity = 0;
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    this.rafId = window.requestAnimationFrame(this.frameLoop);
  }

  public stop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public dispose(): void {
    this.stop();
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
  }

  private initSnow(): void {
    const rng = createSeededRng(20261225);
    this.snow = [];
    const count = 68;
    for (let i = 0; i < count; i++) {
      this.snow.push({
        x: (rng() * 2 - 1) * 1.45,
        y: (rng() * 2 - 1) * 1.25,
        z: 0.52 + rng() * 0.92,
        speed: 0.08 + rng() * 0.16,
        driftFreq: 0.7 + rng() * 1.4,
        phase: rng() * Math.PI * 2,
        char: SNOW_CHARS[Math.floor(rng() * SNOW_CHARS.length)],
      });
    }
  }

  private rebuildSceneGeometry(): void {
    const rng = createSeededRng(12242026);
    const p = this.palette;
    const nodes: TreeNode3D[] = [];

    const rawPhrase = (
      this.config.treeText && this.config.treeText.trim().length > 0
        ? this.config.treeText
        : `MERRY CHRISTMAS ${this.config.name}`
    )
      .toUpperCase()
      .replace(/\s+/g, ' · ');
    const phraseChars = Array.from(rawPhrase.length > 0 ? rawPhrase : 'MERRY CHRISTMAS');

    // 1. Snowy Ground Halo Ring
    const groundPoints = 54;
    for (let i = 0; i < groundPoints; i++) {
      const angle = (i / groundPoints) * Math.PI * 2;
      const rad = 0.34 + (0.44 * ((i * 7) % 11)) / 10;
      nodes.push({
        kind: 'ground',
        x: Math.cos(angle) * rad,
        y: -1.03 + (rng() - 0.5) * 0.015,
        z: Math.sin(angle) * rad,
        char: i % 3 === 0 ? '*' : '.',
        color: lerpColor(p.snow, p.foliageSecondary, 0.35),
        revealOrder: (i / groundPoints) * 0.7,
        emissive: 0.22,
        phase: rng() * Math.PI * 2,
        scaleBoost: 0.86,
        normalAngle: angle,
      });
    }

    // 2. Cylindrical Tree Trunk
    const trunkRows = 9;
    const trunkCols = 9;
    const trunkGlyphs = ['|', '#', ':', '|', '='];
    for (let r = 0; r < trunkRows; r++) {
      const u = r / (trunkRows - 1);
      const y = -1.02 + u * 0.31;
      const rad = 0.105 - u * 0.018;
      for (let c = 0; c < trunkCols; c++) {
        const angle = (c / trunkCols) * Math.PI * 2 + r * 0.35;
        nodes.push({
          kind: 'trunk',
          x: Math.cos(angle) * rad,
          y,
          z: Math.sin(angle) * rad,
          char: trunkGlyphs[(r + c) % trunkGlyphs.length],
          color: lerpColor(p.trunk, [95, 58, 30], (c % 3) * 0.18),
          revealOrder: u,
          emissive: 0.18,
          phase: rng() * Math.PI * 2,
          scaleBoost: 0.94,
          normalAngle: angle,
        });
      }
    }

    // 3. Conical Layered Boughs
    const treeBottomY = -0.76;
    const treeTopY = 0.92;
    const foliageCount = 680;
    const tiers = 7.0;

    for (let i = 0; i < foliageCount; i++) {
      const h = 1 - Math.sqrt(1 - (i + 0.5) / foliageCount);
      const y = treeBottomY + h * (treeTopY - treeBottomY);

      const tierFrac = (h * tiers) % 1;
      const tierFlair = 0.76 + 0.32 * (1 - tierFrac);
      const maxRadius = 0.76 * Math.pow(1 - h, 0.9) * tierFlair + 0.025;

      const theta = i * 2.39996323;
      const shellDepth = i % 5 === 0 ? 0.52 + rng() * 0.3 : 0.86 + rng() * 0.16;
      const radius = maxRadius * shellDepth;

      const x = Math.cos(theta) * radius;
      const z = Math.sin(theta) * radius;

      const shadeMix = clamp((shellDepth - 0.5) * 1.7 + tierFlair * 0.2, 0, 1);
      const baseCol = lerpColor(p.foliageSecondary, p.foliagePrimary, shadeMix);
      const finalCol =
        tierFrac < 0.16 ? lerpColor(baseCol, p.foliageHighlight, 0.45) : baseCol;

      const charIdx = Math.min(
        DENSITY_CHARS.length - 1,
        Math.floor((1 - shellDepth * 0.78 + rng() * 0.28) * DENSITY_CHARS.length),
      );

      nodes.push({
        kind: 'foliage',
        x,
        y,
        z,
        char: DENSITY_CHARS[charIdx],
        color: finalCol,
        revealOrder: h,
        emissive: shellDepth > 0.9 ? 0.42 : 0.2,
        phase: rng() * Math.PI * 2,
        scaleBoost: 1.0,
        normalAngle: theta,
      });
    }

    // 3b. Readable Spiraling Text Ribbon
    const ribbonTurns = 2.6;
    const ribbonStartH = 0.12;
    const ribbonEndH = 0.78;
    const totalRibbonSlots = Math.max(phraseChars.length * 2, 36);
    for (let s = 0; s < totalRibbonSlots; s++) {
      const ch = phraseChars[s % phraseChars.length];
      if (ch === ' ') continue;
      const u = s / totalRibbonSlots;
      const h = ribbonStartH + u * (ribbonEndH - ribbonStartH);
      const y = treeBottomY + h * (treeTopY - treeBottomY);
      const tierFrac = (h * tiers) % 1;
      const tierFlair = 0.78 + 0.3 * (1 - tierFrac);
      const radius = (0.76 * Math.pow(1 - h, 0.9) * tierFlair + 0.03) * 1.05;
      const theta = -u * Math.PI * 2 * ribbonTurns + 1.25;
      const isSeparator = ch === '·';

      nodes.push({
        kind: isSeparator ? 'foliage' : 'letter',
        x: Math.cos(theta) * radius,
        y,
        z: Math.sin(theta) * radius,
        char: isSeparator ? '*' : ch,
        color: isSeparator
          ? p.foliageHighlight
          : lerpColor(p.letterColor, p.starCore, 0.22),
        revealOrder: h,
        emissive: isSeparator ? 0.45 : 0.88,
        phase: s * 0.22,
        scaleBoost: isSeparator ? 0.95 : 1.12,
        normalAngle: theta,
      });
    }

    // 4. Twin Spiraling Luminous Garlands
    const garlandSteps = 105;
    for (let i = 0; i < garlandSteps; i++) {
      const h = 0.04 + (i / garlandSteps) * 0.87;
      const y = treeBottomY + h * (treeTopY - treeBottomY);
      const tierFrac = (h * tiers) % 1;
      const tierFlair = 0.78 + 0.3 * (1 - tierFrac);
      const radius = (0.77 * Math.pow(1 - h, 0.9) * tierFlair + 0.03) * 1.03;
      const theta = h * Math.PI * 2 * 4.5;

      nodes.push({
        kind: 'garland',
        x: Math.cos(theta) * radius,
        y,
        z: Math.sin(theta) * radius,
        char: i % 3 === 0 ? 'o' : '+',
        color: p.garland,
        revealOrder: h,
        emissive: 0.75,
        phase: i * 0.28,
        scaleBoost: 0.96,
        normalAngle: theta,
      });
    }

    // 5. Multicolored Pulsing Ornaments
    const ornamentCount = 50;
    const ornamentGlyphs = ['@', '0', 'o', '*', '@'];
    for (let i = 0; i < ornamentCount; i++) {
      const h = 0.06 + (i / ornamentCount) * 0.84;
      const y = treeBottomY + h * (treeTopY - treeBottomY) - 0.015;
      const tierFrac = (h * tiers) % 1;
      const tierFlair = 0.8 + 0.32 * (1 - tierFrac);
      const radius = (0.76 * Math.pow(1 - h, 0.9) * tierFlair + 0.03) * 1.06;
      const theta = i * 2.15 + 0.7;

      const ornColor = p.ornaments[i % p.ornaments.length];
      nodes.push({
        kind: 'ornament',
        x: Math.cos(theta) * radius,
        y,
        z: Math.sin(theta) * radius,
        char: ornamentGlyphs[i % ornamentGlyphs.length],
        color: ornColor,
        revealOrder: h,
        emissive: 0.95,
        phase: rng() * Math.PI * 2,
        scaleBoost: 1.14,
        normalAngle: theta,
      });
    }

    // 6. Radiant 3D Apex Star
    const starY = treeTopY + 0.1;
    nodes.push({
      kind: 'star',
      x: 0,
      y: starY,
      z: 0,
      char: '★',
      color: p.starCore,
      revealOrder: 0.1,
      emissive: 1.0,
      phase: 0,
      scaleBoost: 1.65,
      normalAngle: 0,
    });

    const starRays: readonly {
      dx: number;
      dy: number;
      dz: number;
      char: string;
      scale: number;
    }[] = [
      { dx: 0, dy: 0.09, dz: 0, char: '|', scale: 1.1 },
      { dx: 0, dy: 0.15, dz: 0, char: '.', scale: 0.95 },
      { dx: 0, dy: -0.075, dz: 0, char: '|', scale: 1.0 },
      { dx: -0.085, dy: 0, dz: 0, char: '-', scale: 1.1 },
      { dx: 0.085, dy: 0, dz: 0, char: '-', scale: 1.1 },
      { dx: -0.145, dy: 0, dz: 0, char: '*', scale: 0.92 },
      { dx: 0.145, dy: 0, dz: 0, char: '*', scale: 0.92 },
      { dx: 0, dy: 0, dz: -0.085, char: '-', scale: 1.05 },
      { dx: 0, dy: 0, dz: 0.085, char: '-', scale: 1.05 },
      { dx: -0.065, dy: 0.065, dz: 0, char: '\\', scale: 1.0 },
      { dx: 0.065, dy: 0.065, dz: 0, char: '/', scale: 1.0 },
      { dx: -0.065, dy: -0.06, dz: 0, char: '/', scale: 1.0 },
      { dx: 0.065, dy: -0.06, dz: 0, char: '\\', scale: 1.0 },
      { dx: 0, dy: 0.065, dz: 0.065, char: '+', scale: 0.95 },
      { dx: 0, dy: 0.065, dz: -0.065, char: '+', scale: 0.95 },
    ];

    starRays.forEach((ray, idx) => {
      nodes.push({
        kind: 'star',
        x: ray.dx,
        y: starY + ray.dy,
        z: ray.dz,
        char: ray.char,
        color: idx % 2 === 0 ? p.starCore : p.starGlow,
        revealOrder: 0.25 + (idx / starRays.length) * 0.75,
        emissive: 0.92,
        phase: idx * 0.5,
        scaleBoost: ray.scale,
        normalAngle: Math.atan2(ray.dz, ray.dx),
      });
    });

    // 7. Miniature 3D ASCII Gift Boxes
    const giftAnchors = [
      { cx: 0.34, cz: 0.24, w: 0.17, h: 0.15, d: 0.17, rot: 0.3 },
      { cx: -0.36, cz: 0.22, w: 0.19, h: 0.17, d: 0.16, rot: -0.45 },
      { cx: 0.12, cz: -0.39, w: 0.16, h: 0.14, d: 0.16, rot: 0.8 },
      { cx: -0.22, cz: -0.33, w: 0.15, h: 0.13, d: 0.15, rot: -0.2 },
    ];

    giftAnchors.forEach((box, bIdx) => {
      const style = p.giftBoxes[bIdx % p.giftBoxes.length];
      const cosR = Math.cos(box.rot);
      const sinR = Math.sin(box.rot);
      const steps = 3;

      for (let ix = 0; ix < steps; ix++) {
        for (let iy = 0; iy < steps; iy++) {
          for (let iz = 0; iz < steps; iz++) {
            const isEdgeX = ix === 0 || ix === steps - 1;
            const isEdgeY = iy === 0 || iy === steps - 1;
            const isEdgeZ = iz === 0 || iz === steps - 1;
            if (!isEdgeX && !isEdgeY && !isEdgeZ) continue;

            const lx = (ix / (steps - 1) - 0.5) * box.w;
            const ly = (iy / (steps - 1)) * box.h;
            const lz = (iz / (steps - 1) - 0.5) * box.d;

            const wx = box.cx + lx * cosR - lz * sinR;
            const wz = box.cz + lx * sinR + lz * cosR;
            const wy = -1.02 + ly;

            const isRibbon = ix === 1 || iz === 1;
            let ch = '#';
            if (iy === steps - 1 && ix === 1 && iz === 1) {
              ch = '*';
            } else if (isRibbon) {
              ch = '+';
            } else if (ix === 0) {
              ch = '[';
            } else if (ix === steps - 1) {
              ch = ']';
            } else {
              ch = '=';
            }

            nodes.push({
              kind: 'gift',
              x: wx,
              y: wy,
              z: wz,
              char: ch,
              color: isRibbon ? style.ribbon : style.box,
              revealOrder: clamp(bIdx * 0.22 + (iy / steps) * 0.34, 0, 1),
              emissive: isRibbon ? 0.65 : 0.38,
              phase: bIdx * 1.1,
              scaleBoost: ch === '*' ? 1.12 : 0.96,
              normalAngle: Math.atan2(wz, wx),
            });
          }
        }
      }
    });

    this.nodes = nodes;
    this.allocatePool(nodes.length);
  }

  private allocatePool(size: number): void {
    this.projectedPool = new Array(size);
    for (let i = 0; i < size; i++) {
      this.projectedPool[i] = {
        sx: 0,
        sy: 0,
        depthZ: 0,
        char: ' ',
        r: 0,
        g: 0,
        b: 0,
        alpha: 0,
        emissive: 0,
        scaleBoost: 1,
        cellIdx: 0,
      };
    }
  }

  private bindInteractions(): void {
    this.canvas.addEventListener('pointerdown', this.handlePointerDown, {
      passive: true,
    });
    window.addEventListener('pointermove', this.handlePointerMove, {
      passive: true,
    });
    window.addEventListener('pointerup', this.handlePointerUp, { passive: true });
    window.addEventListener('pointercancel', this.handlePointerUp, {
      passive: true,
    });
  }

  private handlePointerDown = (e: PointerEvent): void => {
    this.isDragging = true;
    this.lastPointerX = e.clientX;

    // Fun interactive Easter egg: tapping directly on the Bóbr triggers a happy chomp!
    const rect = this.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const hb = this.bobrHitBox;
    if (
      hb.w > 0 &&
      px >= hb.x &&
      px <= hb.x + hb.w &&
      py >= hb.y &&
      py <= hb.y + hb.h
    ) {
      this.bobrBounce = 1.0;
      this.spawnWoodchips(hb.x + hb.w * 0.44, hb.y + hb.h * 0.45, 5, true);
    }
  };

  private spawnWoodchips(x: number, y: number, count: number, withComicLabel = false): void {
    const glyphs = ["'", '.', '*', '~'];
    for (let i = 0; i < count; i++) {
      this.woodchips.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.65) * 48,
        vy: -(24 + Math.random() * 44),
        life: 0,
        maxLife: 0.55 + Math.random() * 0.3,
        text: glyphs[Math.floor(Math.random() * glyphs.length)],
      });
    }
    if (withComicLabel) {
      const label =
        this.config.lang === 'pl'
          ? Math.random() < 0.5
            ? 'Bóbr! 🪵'
            : 'chrup! 🎄'
          : 'chomp! 🪵';
      this.woodchips.push({
        x: x + 4,
        y: y - 22,
        vx: (Math.random() - 0.5) * 10,
        vy: -26,
        life: 0,
        maxLife: 1.05,
        text: label,
        isLabel: true,
      });
    }
  }

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.isDragging) return;
    const dx = e.clientX - this.lastPointerX;
    this.lastPointerX = e.clientX;

    const deltaAngle = (dx / Math.max(220, this.width)) * Math.PI * 1.85;
    this.rotationRad += deltaAngle;
    this.dragVelocity = clamp(deltaAngle * 42, -5.5, 5.5);
  };

  private handlePointerUp = (): void => {
    this.isDragging = false;
  };

  private setupResizeHandling(): void {
    this.measureAndResize();
    this.resizeObserver = new ResizeObserver(() => {
      this.measureAndResize();
    });
    this.resizeObserver.observe(this.canvas);
  }

  private measureAndResize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const cssW = Math.max(180, Math.floor(rect.width || window.innerWidth));
    const cssH = Math.max(180, Math.floor(rect.height || window.innerHeight * 0.66));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.width = cssW;
    this.height = cssH;
    this.dpr = dpr;

    const pixelW = Math.floor(cssW * dpr);
    const pixelH = Math.floor(cssH * dpr);

    this.canvas.width = pixelW;
    this.canvas.height = pixelH;
    this.sceneCanvas.width = pixelW;
    this.sceneCanvas.height = pixelH;

    this.bloomCanvasA.width = Math.max(32, Math.floor(pixelW / 3));
    this.bloomCanvasA.height = Math.max(32, Math.floor(pixelH / 3));
    this.bloomCanvasB.width = Math.max(16, Math.floor(pixelW / 6));
    this.bloomCanvasB.height = Math.max(16, Math.floor(pixelH / 6));

    const minDim = Math.min(cssW * 1.12, cssH * 0.92);
    this.baseFontSize = clamp(Math.round(minDim / 34), 10, 17);

    const cellPx = Math.max(6, Math.floor(this.baseFontSize * 0.64));
    this.zGridCols = Math.max(16, Math.ceil(cssW / cellPx));
    this.zGridRows = Math.max(16, Math.ceil(cssH / cellPx));
    this.zGrid = new Float32Array(this.zGridCols * this.zGridRows);
  }

  private getGlowSprite(r: number, g: number, b: number): HTMLCanvasElement {
    const qr = r & 0xf0;
    const qg = g & 0xf0;
    const qb = b & 0xf0;
    const key = `${qr},${qg},${qb}`;

    let sprite = this.glowSpriteCache.get(key);
    if (sprite) return sprite;

    const size = 64;
    sprite = document.createElement('canvas');
    sprite.width = size;
    sprite.height = size;
    const sCtx = sprite.getContext('2d')!;
    const half = size / 2;

    const grad = sCtx.createRadialGradient(half, half, 1, half, half, half);
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.85)`);
    grad.addColorStop(0.32, `rgba(${r}, ${g}, ${b}, 0.34)`);
    grad.addColorStop(0.7, `rgba(${r}, ${g}, ${b}, 0.08)`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, size, size);

    if (this.glowSpriteCache.size > 64) {
      this.glowSpriteCache.clear();
    }
    this.glowSpriteCache.set(key, sprite);
    return sprite;
  }

  private getNodeRevealScale(node: TreeNode3D, t: number): {
    scale: number;
    spark: number;
  } {
    let localProgress = 0;
    switch (node.kind) {
      case 'ground':
      case 'trunk':
        localProgress = ramp(t, node.revealOrder * 0.65, 0.55 + node.revealOrder * 0.75);
        break;
      case 'foliage':
      case 'letter': {
        const start = 0.75 + node.revealOrder * 3.35;
        localProgress = ramp(t, start, start + 0.75);
        break;
      }
      case 'garland':
      case 'ornament': {
        const start = 3.35 + node.revealOrder * 1.95;
        localProgress = ramp(t, start, start + 0.6);
        break;
      }
      case 'star': {
        const start = 5.15 + node.revealOrder * 0.55;
        localProgress = ramp(t, start, start + 0.65);
        break;
      }
      case 'gift': {
        const start = 5.85 + node.revealOrder * 0.95;
        localProgress = ramp(t, start, start + 0.65);
        break;
      }
    }

    if (localProgress <= 0.001) {
      return { scale: 0, spark: 0 };
    }

    const scale =
      node.kind === 'star' || node.kind === 'ornament' || node.kind === 'gift'
        ? easeOutBack(localProgress)
        : easeOutCubic(localProgress);

    const spark =
      localProgress > 0.02 && localProgress < 0.92
        ? Math.sin(localProgress * Math.PI)
        : 0;

    return { scale, spark };
  }

  private frameLoop = (now: number): void => {
    const dt = clamp((now - this.lastTimestamp) / 1000, 0.001, 0.08);
    this.lastTimestamp = now;

    this.visualElapsed += dt;
    this.bobrClock += dt;
    this.bobrBounce = Math.max(0, this.bobrBounce - dt * 2.4);
    if (!this.timelinePaused) {
      this.elapsed += dt;
      if (this.elapsed >= TIMELINE_DURATION) {
        this.elapsed = this.elapsed % TIMELINE_DURATION;
        this.visualElapsed = this.elapsed;
      }
    }

    const baseSpinRadPerSec = (SPIN_DEG_PER_SEC * Math.PI) / 180;
    if (!this.isDragging) {
      this.rotationRad += (baseSpinRadPerSec + this.dragVelocity) * dt;
      this.dragVelocity *= Math.pow(0.06, dt);
      if (Math.abs(this.dragVelocity) < 0.002) {
        this.dragVelocity = 0;
      }
    }

    // Keep 3D tree gracefully alive while script timeline pauses on DEDYKACJA
    const renderT = Math.min(TIMELINE_DURATION - 0.01, Math.max(this.elapsed, Math.min(this.visualElapsed, 8.5)));
    this.renderFrame(renderT, dt);

    if (this.onTick) {
      this.onTick(this.elapsed, TIMELINE_DURATION);
    }

    this.rafId = window.requestAnimationFrame(this.frameLoop);
  };

  private renderFrame(t: number, dt: number): void {
    const w = this.width;
    const h = this.height;
    const dpr = this.dpr;
    const palette = this.palette;

    const sCtx = this.sceneCtx;
    sCtx.save();
    sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sCtx.clearRect(0, 0, w, h);

    // 1. Background Snowfall with Subtle Parallax
    sCtx.textAlign = 'center';
    sCtx.textBaseline = 'middle';
    const snowCol = palette.snow;

    for (let i = 0; i < this.snow.length; i++) {
      const sp = this.snow[i];
      sp.y += sp.speed * dt * sp.z;
      if (sp.y > 1.28) {
        sp.y = -1.28;
      }
      const sway = Math.sin(t * sp.driftFreq + sp.phase) * 0.06;
      const sx = w * 0.5 + (sp.x + sway) * Math.min(w, h) * 0.46;
      const sy = h * 0.5 + sp.y * h * 0.48;

      if (sx < -12 || sx > w + 12 || sy < -12 || sy > h + 12) continue;

      const alpha = clamp(0.14 + sp.z * 0.24, 0.12, 0.52);
      const fontSize = Math.max(8, Math.round(this.baseFontSize * (0.58 + sp.z * 0.34)));
      sCtx.font = `500 ${fontSize}px "JetBrains Mono", "Fira Code", monospace`;
      sCtx.fillStyle = `rgba(${snowCol[0]}, ${snowCol[1]}, ${snowCol[2]}, ${alpha.toFixed(3)})`;
      sCtx.fillText(sp.char, sx, sy);
    }

    // 2. 3D Projection & Screen-Space Z-Buffer Pass
    this.zGrid.fill(-999);

    const cosY = Math.cos(this.rotationRad);
    const sinY = Math.sin(this.rotationRad);
    const tilt = 0.135;
    const cosX = Math.cos(tilt);
    const sinX = Math.sin(tilt);

    const camDist = 3.25;
    const sceneScale = Math.min(w * 0.92, h * 0.8) * 1.14;
    const centerX = w * 0.5;
    const centerY = h * 0.475;

    const glitchActive =
      palette.glitchIntensity > 0 && Math.sin(t * 7.3) > 0.92 && Math.cos(t * 19.1) > 0.2;
    const glitchBandY = glitchActive ? ((t * 190) % h) : -100;

    let activeCount = 0;

    for (let i = 0; i < this.nodes.length; i++) {
      const node = this.nodes[i];
      const { scale: revealScale, spark } = this.getNodeRevealScale(node, t);
      if (revealScale <= 0.01) continue;

      const nx = node.x * revealScale;
      const nz = node.z * revealScale;
      const ny =
        node.kind === 'star'
          ? node.y
          : -1.03 + (node.y - -1.03) * Math.min(1, revealScale * 1.04);

      const rx = nx * cosY + nz * sinY;
      const rz0 = -nx * sinY + nz * cosY;

      const ry = ny * cosX - rz0 * sinX;
      const depthZ = ny * sinX + rz0 * cosX;

      const persp = 1 / (camDist - depthZ);
      let sx = centerX + rx * persp * sceneScale;
      const sy = centerY - ry * persp * sceneScale;

      if (glitchActive && Math.abs(sy - glitchBandY) < 18) {
        sx += Math.sin(sy * 0.9 + t * 60) * 8 * palette.glitchIntensity;
      }

      if (sx < -20 || sx > w + 20 || sy < -20 || sy > h + 20) continue;

      let drawChar = node.char;
      if (node.kind === 'foliage' && (drawChar === '#' || drawChar === '%' || drawChar === '+')) {
        const rotAzimuth = node.normalAngle - this.rotationRad;
        if (Math.abs(Math.sin(rotAzimuth)) < 0.28) {
          drawChar = rx < 0 ? '/' : '\\';
        }
      }

      let pulse = 1.0;
      if (node.kind === 'ornament') {
        pulse = 0.76 + 0.34 * Math.sin(t * 4.5 + node.phase);
      } else if (node.kind === 'garland') {
        pulse = 0.72 + 0.36 * Math.sin(t * 5.2 - node.phase);
      } else if (node.kind === 'star') {
        pulse = 0.88 + 0.2 * Math.sin(t * 6.0 + node.phase);
      } else if (node.kind === 'letter') {
        pulse = 0.9 + 0.15 * Math.sin(t * 2.6 + node.phase);
      }

      const depthNorm = clamp((depthZ + 0.82) / 1.64, 0, 1);
      // Softer, comfortable luminance without blinding white construction flash
      const softSpark = spark * 0.14;
      const brightness = (0.36 + 0.56 * depthNorm) * pulse + softSpark;

      const r = clamp(Math.round(node.color[0] * brightness + spark * 18), 0, 255);
      const g = clamp(Math.round(node.color[1] * brightness + spark * 18), 0, 255);
      const b = clamp(Math.round(node.color[2] * brightness + spark * 18), 0, 255);

      const gx = clamp(Math.floor((sx / w) * this.zGridCols), 0, this.zGridCols - 1);
      const gy = clamp(Math.floor((sy / h) * this.zGridRows), 0, this.zGridRows - 1);
      const cellIdx = gy * this.zGridCols + gx;
      if (depthZ > this.zGrid[cellIdx]) {
        this.zGrid[cellIdx] = depthZ;
      }

      const item = this.projectedPool[activeCount++];
      item.sx = sx;
      item.sy = sy;
      item.depthZ = depthZ;
      item.char = drawChar;
      item.r = r;
      item.g = g;
      item.b = b;
      item.alpha = clamp(0.4 + 0.56 * depthNorm + spark * 0.12, 0.22, 0.96);
      item.emissive = clamp(
        (node.emissive * (0.36 + 0.52 * depthNorm) + spark * 0.15) *
          palette.bloomStrength,
        0,
        0.88,
      );
      item.scaleBoost = node.scaleBoost * (0.86 + 0.26 * depthNorm);
      item.cellIdx = cellIdx;
    }

    const visibleSlice = this.projectedPool.slice(0, activeCount);
    visibleSlice.sort((a, b) => a.depthZ - b.depthZ);

    const bCtxA = this.bloomCtxA;
    const bwA = this.bloomCanvasA.width;
    const bhA = this.bloomCanvasA.height;
    bCtxA.save();
    bCtxA.setTransform(1, 0, 0, 1, 0, 0);
    bCtxA.clearRect(0, 0, bwA, bhA);
    bCtxA.globalCompositeOperation = 'lighter';

    const scaleToBloomX = bwA / w;
    const scaleToBloomY = bhA / h;

    let currentFontPx = -1;
    for (let i = 0; i < visibleSlice.length; i++) {
      const it = visibleSlice[i];
      const nearestZ = this.zGrid[it.cellIdx];
      let finalAlpha = it.alpha;
      if (it.depthZ < nearestZ - 0.22) {
        finalAlpha *= 0.2;
      }
      if (finalAlpha < 0.08) continue;

      const fontPx = Math.max(8, Math.round(this.baseFontSize * it.scaleBoost));
      if (fontPx !== currentFontPx) {
        currentFontPx = fontPx;
        sCtx.font = `700 ${fontPx}px "JetBrains Mono", "Fira Code", monospace`;
      }

      sCtx.fillStyle = `rgba(${it.r}, ${it.g}, ${it.b}, ${finalAlpha.toFixed(3)})`;
      sCtx.fillText(it.char, it.sx, it.sy);

      if (it.emissive > 0.36 && finalAlpha > 0.38) {
        const sprite = this.getGlowSprite(it.r, it.g, it.b);
        const radius = fontPx * (1.25 + it.emissive * 1.15) * scaleToBloomX;
        bCtxA.globalAlpha = clamp(it.emissive * 0.42, 0.06, 0.65);
        bCtxA.drawImage(
          sprite,
          it.sx * scaleToBloomX - radius,
          it.sy * scaleToBloomY - radius,
          radius * 2,
          radius * 2,
        );
      }
    }

    // Draw glowing "MERRY CHRISTMAS" / "WESOŁYCH ŚWIĄT" greeting banner with live typewriter reveal
    const bannerProgress = ramp(t, 4.2, 6.2);
    if (bannerProgress > 0.01) {
      const fullBanner = `✦ ${(
        this.config.treeText && this.config.treeText.trim().length > 0
          ? this.config.treeText
          : 'MERRY CHRISTMAS'
      ).toUpperCase()} ✦`;
      const chars = Array.from(fullBanner);
      const visibleCount = Math.max(1, Math.floor(bannerProgress * chars.length));
      const typedSlice = chars.slice(0, visibleCount).join('');
      const showCursor = bannerProgress < 1 && Math.floor(t * 8) % 2 === 0;
      const displayBanner = showCursor ? `${typedSlice}▍` : typedSlice;

      const bannerSize = clamp(
        Math.round(w / Math.max(18, chars.length * 0.88)),
        12,
        20,
      );
      const lc = palette.letterColor;
      const sc = palette.starGlow;
      const bannerY = h * 0.915;

      sCtx.save();
      sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sCtx.textAlign = 'center';
      sCtx.textBaseline = 'middle';
      sCtx.font = `700 ${bannerSize}px "JetBrains Mono", "Fira Code", monospace`;
      sCtx.shadowColor = `rgba(${sc[0]}, ${sc[1]}, ${sc[2]}, 0.75)`;
      sCtx.shadowBlur = 12;
      sCtx.fillStyle = `rgba(${lc[0]}, ${lc[1]}, ${lc[2]}, 0.96)`;
      sCtx.fillText(displayBanner, w * 0.5, bannerY);
      sCtx.restore();
    }

    sCtx.restore();

    bCtxA.globalAlpha = 0.32 * palette.bloomStrength;
    bCtxA.drawImage(this.sceneCanvas, 0, 0, bwA, bhA);
    bCtxA.restore();

    const bCtxB = this.bloomCtxB;
    const bwB = this.bloomCanvasB.width;
    const bhB = this.bloomCanvasB.height;
    bCtxB.clearRect(0, 0, bwB, bhB);
    bCtxB.imageSmoothingEnabled = true;
    bCtxB.drawImage(this.bloomCanvasA, 0, 0, bwB, bhB);

    // 4. Final Composite onto Primary Display Canvas
    const mCtx = this.ctx;
    const pw = this.canvas.width;
    const ph = this.canvas.height;

    mCtx.save();
    mCtx.setTransform(1, 0, 0, 1, 0, 0);
    mCtx.globalCompositeOperation = 'source-over';
    mCtx.fillStyle = palette.bg;
    mCtx.fillRect(0, 0, pw, ph);

    // Ambient floor reflection
    const floorGrad = mCtx.createRadialGradient(
      pw * 0.5,
      ph * 0.84,
      2,
      pw * 0.5,
      ph * 0.84,
      Math.min(pw, ph) * 0.44,
    );
    const fc: RGB = palette.foliagePrimary;
    floorGrad.addColorStop(0, `rgba(${fc[0]}, ${fc[1]}, ${fc[2]}, 0.09)`);
    floorGrad.addColorStop(1, 'rgba(5, 5, 8, 0)');
    mCtx.fillStyle = floorGrad;
    mCtx.fillRect(0, 0, pw, ph);

    // Gentle, realistic neon halo (no harsh glare) + crisp source-over foreground glyphs
    mCtx.imageSmoothingEnabled = true;
    mCtx.globalCompositeOperation = 'lighter';
    mCtx.globalAlpha = 0.32;
    mCtx.drawImage(this.bloomCanvasB, 0, 0, pw, ph);
    mCtx.globalAlpha = 0.24;
    mCtx.drawImage(this.bloomCanvasA, 0, 0, pw, ph);

    mCtx.globalCompositeOperation = 'source-over';
    mCtx.globalAlpha = 1.0;
    mCtx.drawImage(this.sceneCanvas, 0, 0, pw, ph);

    // 5. Render adorable Polish Bóbr in Santa hat happily munching a pine branch beside the tree trunk!
    if (this.bobrReady && this.bobrSheet) {
      this.drawMunchingBobr(mCtx, t, dt);
    }

    mCtx.restore();
  }

  private drawMunchingBobr(mCtx: CanvasRenderingContext2D, t: number, dt: number): void {
    const img = this.bobrSheet!;
    const frameW = img.naturalWidth / 4;
    const frameH = img.naturalHeight;
    if (frameW <= 0 || frameH <= 0) return;

    // Pop in playfully right after the tree branches & gifts settle (t = 5.0s -> 5.9s)
    const popScale = easeOutBack(ramp(t, 5.0, 5.9));
    if (popScale <= 0.01) {
      this.bobrHitBox = { x: 0, y: 0, w: 0, h: 0 };
      return;
    }

    // Resolve current step in natural comic munching sequence
    const cycleT = this.bobrClock % BOBR_CYCLE_TOTAL;
    let accum = 0;
    let stepIdx = 0;
    let stepLocalU = 0;
    for (let i = 0; i < BOBR_CYCLE.length; i++) {
      const s = BOBR_CYCLE[i];
      if (cycleT < accum + s.dur || i === BOBR_CYCLE.length - 1) {
        stepIdx = i;
        stepLocalU = clamp((cycleT - accum) / s.dur, 0, 1);
        break;
      }
      accum += s.dur;
    }
    const step = BOBR_CYCLE[stepIdx];

    const dpr = this.dpr;
    const w = this.width;
    const h = this.height;

    // Position charmingly at the bottom-right side of the Christmas tree base (branch pointing toward tree!)
    const bobrCssH = clamp(Math.min(h * 0.25, w * 0.31), 76, 126);
    const bobrCssW = bobrCssH * (frameW / frameH);
    const anchorCssX = w * 0.5 + Math.min(w * 0.28, bobrCssW * 1.15);
    const anchorCssY = h * 0.855;

    this.bobrHitBox = {
      x: anchorCssX - bobrCssW * 0.5,
      y: anchorCssY - bobrCssH,
      w: bobrCssW,
      h: bobrCssH,
    };

    // Burst tiny woodchips right on each CHOMP beat!
    if (stepIdx !== this.bobrLastStep) {
      this.bobrLastStep = stepIdx;
      if (step.chomp && t > 5.8) {
        this.spawnWoodchips(
          anchorCssX - bobrCssW * 0.04,
          anchorCssY - bobrCssH * 0.52,
          4,
          false,
        );
      }
    }

    // Subtle organic chomp squash + optional happy tap bounce
    const chompSquash = step.chomp ? Math.sin(stepLocalU * Math.PI) * 0.032 : 0;
    const tapHop = Math.sin(this.bobrBounce * Math.PI) * 11;
    const scaleX = popScale * (1 + chompSquash);
    const scaleY = popScale * (1 - chompSquash * 0.85);
    const subtleTilt = step.chomp ? -0.025 * Math.sin(stepLocalU * Math.PI) : 0;

    const pxX = anchorCssX * dpr;
    const pxY = anchorCssY * dpr;
    const pxW = bobrCssW * dpr;
    const pxH = bobrCssH * dpr;

    mCtx.save();
    mCtx.globalCompositeOperation = 'source-over';

    // Soft grounded shadow under our sitting Bóbr
    mCtx.fillStyle = 'rgba(0, 0, 0, 0.52)';
    mCtx.beginPath();
    mCtx.ellipse(pxX, pxY - 3 * dpr, pxW * 0.36 * popScale, 6 * dpr * popScale, 0, 0, Math.PI * 2);
    mCtx.fill();

    mCtx.translate(pxX, pxY - tapHop * dpr);
    mCtx.rotate(subtleTilt);
    mCtx.scale(scaleX, scaleY);

    // Subtle warm Christmas candlelight rim behind his Santa hat & fluffy fur
    mCtx.shadowColor = 'rgba(255, 208, 128, 0.22)';
    mCtx.shadowBlur = 12 * dpr;
    mCtx.imageSmoothingEnabled = true;
    mCtx.imageSmoothingQuality = 'high';

    mCtx.drawImage(
      img,
      step.frame * frameW,
      0,
      frameW,
      frameH,
      -pxW * 0.5,
      -pxH,
      pxW,
      pxH,
    );
    mCtx.restore();

    // Update & render tiny woodchip sparks + comic tap label
    if (this.woodchips.length > 0) {
      mCtx.save();
      mCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      mCtx.textAlign = 'center';
      mCtx.textBaseline = 'middle';

      for (let i = this.woodchips.length - 1; i >= 0; i--) {
        const chip = this.woodchips[i];
        chip.life += dt;
        if (chip.life >= chip.maxLife) {
          this.woodchips.splice(i, 1);
          continue;
        }
        chip.x += chip.vx * dt;
        chip.y += chip.vy * dt;
        if (!chip.isLabel) {
          chip.vy += 110 * dt; // Gravity on falling woodchips!
        }
        const u = chip.life / chip.maxLife;
        const alpha = chip.isLabel ? Math.sin(u * Math.PI) : 1 - u;

        if (chip.isLabel) {
          mCtx.font = '700 12px "JetBrains Mono", sans-serif';
          mCtx.fillStyle = `rgba(255, 224, 140, ${alpha.toFixed(3)})`;
        } else {
          mCtx.font = '700 11px "JetBrains Mono", monospace';
          mCtx.fillStyle = `rgba(218, 162, 102, ${alpha.toFixed(3)})`;
        }
        mCtx.fillText(chip.text, chip.x, chip.y);
      }

      mCtx.restore();
    }
  }
}
