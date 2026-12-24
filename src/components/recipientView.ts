import { HolidayChimeSynth } from '../audio/chimeSynth';
import { THEMES } from '../data/themes';
import { AsciiTreeEngine } from '../engine/asciiTreeEngine';
import type { RecipientConfig } from '../types';
import { CodePanel } from './codePanel';

export interface RecipientViewOptions {
  embeddedPreview?: boolean;
  primedSynth?: HolidayChimeSynth;
  autoStartAudio?: boolean;
}

export class RecipientView {
  private readonly root: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly greetingNameEl: HTMLElement;
  private readonly audioBtn: HTMLButtonElement;
  private readonly replayBtn: HTMLButtonElement;

  private readonly engine: AsciiTreeEngine;
  private readonly codePanel: CodePanel;
  private readonly synth: HolidayChimeSynth;

  private config: RecipientConfig;
  private hasAutoPromptedAudio = false;

  constructor(
    container: HTMLElement,
    initialConfig: RecipientConfig,
    options: RecipientViewOptions = {},
  ) {
    this.config = initialConfig;
    this.synth =
      options.primedSynth ??
      new HolidayChimeSynth(initialConfig.musicStyle ?? 'chime');

    this.root = document.createElement('div');
    this.root.className = options.embeddedPreview
      ? 'experience-shell experience-shell--embedded'
      : 'experience-shell';

    // Top ~67% Visual Stage (completely unobstructed on mobile!)
    const stage = document.createElement('main');
    stage.className = 'tree-stage';

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'tree-canvas';
    this.canvas.setAttribute(
      'aria-label',
      'Interactive 3D holiday animation — drag horizontally to interact',
    );
    stage.appendChild(this.canvas);

    // Floating minimal controls (top-right)
    const controls = document.createElement('div');
    controls.className = 'stage-controls';

    this.audioBtn = document.createElement('button');
    this.audioBtn.type = 'button';
    this.audioBtn.className = 'icon-btn';
    this.audioBtn.title = 'Toggle holiday chimes';
    this.audioBtn.setAttribute('aria-label', 'Toggle holiday chimes');

    this.replayBtn = document.createElement('button');
    this.replayBtn.type = 'button';
    this.replayBtn.className = 'icon-btn';
    this.replayBtn.title = 'Replay animation';
    this.replayBtn.setAttribute('aria-label', 'Replay animation');
    this.replayBtn.innerHTML = `
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M3 12a9 9 0 1 0 3-6.7L3 8"/>
        <path d="M3 3v5h5"/>
      </svg>
    `;

    controls.appendChild(this.audioBtn);
    controls.appendChild(this.replayBtn);
    stage.appendChild(controls);

    // Ultra-slim 1-line greeting badge (never overlaps the 3D tree or Jula on mobile;
    // the full dedication message now types out live inside DEDICATION / DEDYKACJA in the bottom code panel!)
    const greetingBadge = document.createElement('div');
    greetingBadge.className = 'greeting-pill';
    greetingBadge.innerHTML = `
      <span class="dedication-sparkle" aria-hidden="true">✦</span>
      <span class="dedication-to"></span>
    `;
    this.greetingNameEl = greetingBadge.querySelector('.dedication-to')!;
    stage.appendChild(greetingBadge);

    // Drag hint micro-label
    const hint = document.createElement('div');
    hint.className = 'drag-hint';
    hint.textContent =
      initialConfig.lang === 'pl'
        ? '⇄ przeciągnij, aby obrócić'
        : '⇄ drag to spin';
    stage.appendChild(hint);

    this.root.appendChild(stage);
    container.appendChild(this.root);

    // 3D Rendering Engine + Bottom Live Code Panel synced together
    this.codePanel = new CodePanel(this.root, initialConfig, {
      onDedicationPauseChange: (paused) => {
        this.engine?.setTimelinePaused(paused);
      },
    });

    this.engine = new AsciiTreeEngine(
      this.canvas,
      initialConfig,
      (elapsed, duration) => {
        this.codePanel.syncTimeline(elapsed, duration);
      },
    );

    this.applyThemeAndContent(initialConfig);
    this.bindEvents();
    this.engine.start();

    if (options.autoStartAudio && initialConfig.music !== false) {
      this.hasAutoPromptedAudio = this.synth.isPlaying();
      void this.synth.start().then(() => {
        this.hasAutoPromptedAudio = this.synth.isPlaying();
        this.refreshAudioButton();
      });
    }
  }

  public updateConfig(nextConfig: RecipientConfig, restart = false): void {
    this.config = nextConfig;
    this.synth.setStyle(nextConfig.musicStyle ?? 'chime');
    this.applyThemeAndContent(nextConfig);
    this.codePanel.updateConfig(nextConfig);
    this.engine.updateConfig(nextConfig, restart);
    if (restart) {
      this.codePanel.resetScroll();
    }
    if (nextConfig.music === false && this.synth.isPlaying()) {
      this.synth.stop();
      this.refreshAudioButton();
    }
  }

  public replay(): void {
    this.engine.replay();
    this.codePanel.resetScroll();
  }

  public dispose(): void {
    this.codePanel.dispose();
    this.engine.dispose();
    this.synth.dispose();
    this.root.remove();
  }

  private applyThemeAndContent(config: RecipientConfig): void {
    const palette = THEMES[config.theme] ?? THEMES.classic;
    this.root.style.setProperty('--theme-accent', palette.accentHex);
    this.root.style.setProperty('--theme-secondary', palette.secondaryHex);

    const displayName = config.name && config.name.trim() ? config.name.trim() : 'You';
    this.greetingNameEl.textContent = config.greetingLabel
      ? config.greetingLabel
      : `For ${displayName}`;

    if (config.lang === 'pl') {
      this.audioBtn.title = 'Muzyka świąteczna';
      this.audioBtn.setAttribute('aria-label', 'Muzyka świąteczna');
      this.replayBtn.title = 'Odtwórz ponownie';
      this.replayBtn.setAttribute('aria-label', 'Odtwórz ponownie');
    }

    this.audioBtn.style.display = config.music === false ? 'none' : 'inline-flex';
    this.refreshAudioButton();
  }

  private bindEvents(): void {
    this.replayBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.replay();
    });

    this.audioBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      this.hasAutoPromptedAudio = true;
      await this.synth.toggle();
      this.refreshAudioButton();
    });

    const unlockOnTap = async (e: PointerEvent): Promise<void> => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('.stage-controls')) {
        return;
      }
      if (this.config.music !== false && !this.hasAutoPromptedAudio && !this.synth.isPlaying()) {
        await this.synth.start();
        if (this.synth.isPlaying()) {
          this.hasAutoPromptedAudio = true;
          this.root.removeEventListener('pointerdown', unlockOnTap);
        }
        this.refreshAudioButton();
      }
    };

    this.root.addEventListener('pointerdown', unlockOnTap);
  }

  private refreshAudioButton(): void {
    const active = this.synth.isPlaying();
    this.audioBtn.classList.toggle('is-active', active);
    this.audioBtn.innerHTML = active
      ? `
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
          <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
          <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
        </svg>
      `
      : `
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
          <line x1="23" y1="9" x2="17" y2="15"/>
          <line x1="17" y1="9" x2="23" y2="15"/>
        </svg>
      `;
  }
}
