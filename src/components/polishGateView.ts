import { HolidayChimeSynth, holidayUiSfx } from '../audio/chimeSynth';
import {
  matchPolishPerson,
  type PolishPerson,
} from '../data/polishFamily';

export interface PolishGateCallbacks {
  onSelectPerson: (person: PolishPerson, primedSynth: HolidayChimeSynth) => void;
}

interface GateSnowflake {
  x: number;
  y: number;
  r: number;
  vy: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  alpha: number;
  warmGold: boolean;
}

export class PolishGateView {
  private readonly root: HTMLElement;
  private readonly snowCanvas: HTMLCanvasElement;
  private readonly snowCtx: CanvasRenderingContext2D;
  private readonly formStageEl: HTMLElement;
  private readonly form: HTMLFormElement;
  private readonly input: HTMLInputElement;
  private readonly confirmStageEl: HTMLElement;
  private readonly confirmListEl: HTMLElement;
  private readonly backBtn: HTMLButtonElement;
  private readonly feedbackEl: HTMLElement;
  private readonly welcomeOverlay: HTMLElement;
  private readonly welcomeTitleEl: HTMLElement;
  private readonly welcomeSubEl: HTMLElement;
  private readonly callbacks: PolishGateCallbacks;

  private flakes: GateSnowflake[] = [];
  private rafId: number | null = null;
  private lastTs = 0;

  constructor(container: HTMLElement, callbacks: PolishGateCallbacks) {
    this.callbacks = callbacks;

    this.root = document.createElement('div');
    this.root.className = 'pl-gate';

    this.root.innerHTML = `
      <canvas class="pl-gate-snow" aria-hidden="true"></canvas>
      <div class="pl-gate-glow" aria-hidden="true"></div>

      <div class="pl-gate-card">
        <!-- Festive Golden Star & Pine Crest -->
        <div class="pl-gate-crest" aria-hidden="true">
          <span class="pl-crest-line"></span>
          <svg viewBox="0 0 36 36" width="28" height="28" fill="none">
            <path d="M18 2L20.8 13.2L32 16L20.8 18.8L18 30L15.2 18.8L4 16L15.2 13.2L18 2Z" fill="#ffd984"/>
            <circle cx="18" cy="16" r="3" fill="#fff9e6"/>
          </svg>
          <span class="pl-crest-line"></span>
        </div>

        <div class="pl-gate-ribbon">WESOŁYCH ŚWIĄT</div>

        <!-- Stage 1: Cozy Christmas Name Envelope -->
        <div class="pl-stage-form">
          <h1 class="pl-gate-title">Świąteczna Niespodzianka</h1>
          <p class="pl-gate-subtitle">
            Pod choinką czeka na Ciebie osobista kartka. Zdradź nam swoje imię, aby ją rozpakować:
          </p>

          <form class="pl-gate-form" autocomplete="off">
            <div class="pl-gate-input-wrap">
              <input
                type="text"
                class="pl-gate-input"
                name="name"
                maxlength="40"
                placeholder="Twoje imię..."
                aria-label="Twoje imię"
              />
            </div>
            <button type="submit" class="pl-gate-submit">
              <span>Rozpakuj kartkę</span>
              <span aria-hidden="true">🎄</span>
            </button>
          </form>

          <div class="pl-gate-feedback" role="status" aria-live="polite"></div>
        </div>

        <!-- Stage 2: Warm Candlelit Christmas Gift-Tag Confirmation -->
        <div class="pl-stage-confirm" hidden>
          <div class="pl-gift-tag-icon" aria-hidden="true">🎁</div>
          <h2 class="pl-confirm-heading">Znaleźliśmy prezent pod choinką!</h2>
          <p class="pl-confirm-sub">Upewnijmy się tylko, że trafi w dobre ręce:</p>
          <div class="pl-confirm-list"></div>
          <button type="button" class="pl-back-btn">← Wpisz inne imię</button>
        </div>
      </div>

      <div class="pl-welcome-toast" hidden>
        <div class="pl-welcome-sparkle" aria-hidden="true">✶</div>
        <div class="pl-welcome-title"></div>
        <div class="pl-welcome-sub"></div>
      </div>
    `;

    container.appendChild(this.root);

    this.snowCanvas = this.root.querySelector('.pl-gate-snow')!;
    this.snowCtx = this.snowCanvas.getContext('2d')!;
    this.formStageEl = this.root.querySelector('.pl-stage-form')!;
    this.form = this.root.querySelector('.pl-gate-form')!;
    this.input = this.root.querySelector('.pl-gate-input')!;
    this.confirmStageEl = this.root.querySelector('.pl-stage-confirm')!;
    this.confirmListEl = this.root.querySelector('.pl-confirm-list')!;
    this.backBtn = this.root.querySelector('.pl-back-btn')!;
    this.feedbackEl = this.root.querySelector('.pl-gate-feedback')!;
    this.welcomeOverlay = this.root.querySelector('.pl-welcome-toast')!;
    this.welcomeTitleEl = this.root.querySelector('.pl-welcome-title')!;
    this.welcomeSubEl = this.root.querySelector('.pl-welcome-sub')!;

    this.initSnowfall();

    this.form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleSubmit();
    });

    this.input.addEventListener('input', () => {
      this.feedbackEl.textContent = '';
    });

    this.backBtn.addEventListener('click', () => {
      this.confirmStageEl.hidden = true;
      this.formStageEl.hidden = false;
      this.input.focus();
    });
  }

  public dispose(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this.resizeSnow);
    this.root.remove();
  }

  private initSnowfall(): void {
    this.flakes = [];
    for (let i = 0; i < 46; i++) {
      this.flakes.push({
        x: Math.random(),
        y: Math.random(),
        r: 1.1 + Math.random() * 2.4,
        vy: 0.025 + Math.random() * 0.048,
        swayAmp: 0.012 + Math.random() * 0.024,
        swayFreq: 0.6 + Math.random() * 1.1,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.18 + Math.random() * 0.42,
        warmGold: i % 4 === 0,
      });
    }
    this.resizeSnow();
    window.addEventListener('resize', this.resizeSnow, { passive: true });
    this.lastTs = performance.now();
    this.rafId = window.requestAnimationFrame(this.tickSnow);
  }

  private resizeSnow = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.snowCanvas.width = Math.floor(window.innerWidth * dpr);
    this.snowCanvas.height = Math.floor(window.innerHeight * dpr);
  };

  private tickSnow = (now: number): void => {
    const dt = Math.min(0.06, (now - this.lastTs) / 1000);
    this.lastTs = now;
    const t = now / 1000;

    const w = this.snowCanvas.width;
    const h = this.snowCanvas.height;
    const ctx = this.snowCtx;
    ctx.clearRect(0, 0, w, h);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (let i = 0; i < this.flakes.length; i++) {
      const f = this.flakes[i];
      f.y += f.vy * dt;
      if (f.y > 1.04) {
        f.y = -0.04;
        f.x = Math.random();
      }
      const px = (f.x + Math.sin(t * f.swayFreq + f.phase) * f.swayAmp) * w;
      const py = f.y * h;

      ctx.beginPath();
      ctx.arc(px, py, f.r * dpr, 0, Math.PI * 2);
      ctx.fillStyle = f.warmGold
        ? `rgba(255, 217, 132, ${f.alpha.toFixed(3)})`
        : `rgba(236, 244, 255, ${f.alpha.toFixed(3)})`;
      ctx.fill();
    }

    this.rafId = window.requestAnimationFrame(this.tickSnow);
  };

  private handleSubmit(): void {
    const raw = this.input.value;
    const result = matchPolishPerson(raw);

    if (result.type === 'exact' && result.candidates.length === 1) {
      this.input.blur();
      this.enterPresentation(result.candidates[0]);
      return;
    }

    if (result.type === 'confirm' && result.candidates.length > 0) {
      this.input.blur();
      holidayUiSfx.playConfirmBell();
      this.renderConfirmGiftTags(result.candidates);
      return;
    }

    holidayUiSfx.playGentleHint();
    this.feedbackEl.textContent =
      'Nie znaleźliśmy jeszcze tej etykiety pod choinką — wpisz swoje imię lub zdrobnienie ✨';
  }

  private renderConfirmGiftTags(candidates: PolishPerson[]): void {
    this.feedbackEl.textContent = '';
    this.formStageEl.hidden = true;
    this.confirmStageEl.hidden = false;
    this.confirmListEl.innerHTML = '';

    candidates.forEach((person) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pl-confirm-btn';

      const qSpan = document.createElement('span');
      qSpan.className = 'pl-confirm-q';
      qSpan.textContent = `„${person.confirmPrompt}”`;

      const ctaSpan = document.createElement('span');
      ctaSpan.className = 'pl-confirm-cta';
      ctaSpan.textContent = '🎄 Tak, to dla mnie! Otwórz kartkę ✨';

      btn.appendChild(qSpan);
      btn.appendChild(ctaSpan);

      btn.addEventListener('click', () => {
        this.enterPresentation(person);
      });

      this.confirmListEl.appendChild(btn);
    });
  }

  private enterPresentation(person: PolishPerson): void {
    // Play subtle warm Christmas celesta unwrap chime & synchronously prime the tree's audio context
    holidayUiSfx.playUnwrapSparkle();
    const primedSynth = new HolidayChimeSynth(person.musicStyle ?? 'chime');
    primedSynth.primeOnGesture();

    this.welcomeTitleEl.textContent = `Wesołych Świąt, ${person.greeting}`;
    this.welcomeSubEl.textContent = person.familyBanner;
    this.welcomeOverlay.hidden = false;
    this.root.classList.add('is-transitioning');

    window.setTimeout(() => {
      this.dispose();
      this.callbacks.onSelectPerson(person, primedSynth);
    }, 1150);
  }
}
