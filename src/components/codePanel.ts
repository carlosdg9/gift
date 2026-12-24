import { THEMES } from '../data/themes';
import type { RecipientConfig } from '../types';
import { buildScriptFilename } from '../utils/urlCodec';

const PY_KEYWORDS = new Set([
  'import',
  'from',
  'def',
  'return',
  'for',
  'in',
  'if',
  'else',
  'elif',
  'while',
  'yield',
  'True',
  'False',
  'None',
  'and',
  'or',
  'not',
]);

const PY_BUILTINS = new Set([
  'ramp',
  'ease',
  'smooth',
  'rgb',
  'clamp',
  'sin',
  'cos',
  'pi',
  'tau',
  'sqrt',
  'range',
  'len',
  'enumerate',
  'int',
  'max',
  'project_3d',
  'bloom_pass',
  'render_frame',
  'render_dance_frame',
  'render_disco_ball_3d',
  'draw_avatar',
  'typewriter_banner',
]);

const DEDICATION_TOKEN = '__LIVE_DEDICATION_SLOT__';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapePythonString(str: string): string {
  return str.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, ' ');
}

/**
 * Generates the personalized mathematical Python script displayed in the bottom live editor.
 * Places `DEDICATION_TOKEN` on the dedication line so CodePanel can render a live,
 * mobile-wrapped typewriter block and pause auto-scroll until typing + reading finishes.
 */
export function generatePersonalizedCode(config: RecipientConfig): string {
  if (config.customCode && config.customCode.trim().length > 0) {
    return config.customCode.trim();
  }

  const palette = THEMES[config.theme] ?? THEMES.classic;
  const safeName = escapePythonString(config.name || 'Friend');
  const phrase = escapePythonString(
    (config.treeText && config.treeText.trim().length > 0
      ? config.treeText
      : `MERRY CHRISTMAS ${config.name}`
    ).toUpperCase(),
  );
  const [fr, fg, fb] = palette.foliagePrimary;
  const [sr, sg, sb] = palette.starGlow;

  const isPl = config.lang === 'pl';
  const filename = isPl
    ? `wesolych_swiat_${buildScriptFilename(config.name).replace(/^merry_christmas_/, '')}`
    : buildScriptFilename(config.name);
  const safeFamily = config.familyBanner
    ? escapePythonString(config.familyBanner)
    : 'Wesołych Świąt!';

  if (isPl) {
    return `# ${filename} — Generatywny Shader ASCII 3D
from math import sin, cos, sqrt, tau

ODBIORCA   = "${escapePythonString(config.greetingLabel || safeName)}"
RODZINA    = "${safeFamily}"
DEDYKACJA  = ${DEDICATION_TOKEN}
HASLO      = "${phrase}"

MOTYW      = "${palette.id}"
OBROT      = 24.0   # deg/s wokół osi Y
CZAS_PETLI = 30.0   # sekundy
TLO_HEX    = "#050508"

def clamp(x, lo=0.0, hi=1.0):
    return lo if x < lo else (hi if x > hi else x)

def ramp(t, t0, t1):
    return clamp((t - t0) / max(1e-5, t1 - t0))

def ease(x):
    c = clamp(x)
    return 1.0 - (1.0 - c) ** 3

def smooth(a, b, t):
    k = clamp((t - a) / max(1e-5, b - a))
    return k * k * (3.0 - 2.0 * k)

def rgb(r, g, b, glow=1.0):
    return (int(r * glow), int(g * glow), int(b * glow))

def project_3d(x, y, z, theta, cam_z=3.25):
    rx =  x * cos(theta) + z * sin(theta)
    rz = -x * sin(theta) + z * cos(theta)
    w  = 1.0 / (cam_z - rz)
    return rx * w, y * w, rz

def render_frame(t, zbuf):
    theta = (OBROT * t) * (tau / 360.0)
    galaz_k = ease(ramp(t, 0.8, 4.8))
    gwiazda = smooth(5.1, 6.4, t)

    for i in range(680):
        h = 1.0 - sqrt(1.0 - (i + 0.5) / 680.0)
        if h > galaz_k:
            continue
        r = 0.76 * ((1.0 - h) ** 0.9) * (0.78 + 0.3 * ((h * 7) % 1))
        phi = i * 2.39996323
        sx, sy, depth = project_3d(cos(phi) * r, -0.76 + h * 1.68, sin(phi) * r, theta)

        if depth > zbuf[sx, sy]:
            zbuf[sx, sy] = depth
            znak = HASLO[i % len(HASLO)] if i % 4 == 0 else "#@%*+o."[i % 7]
            blask = 0.42 + 0.72 * clamp((depth + 0.8) / 1.6)
            bloom_pass(sx, sy, znak, rgb(${fr}, ${fg}, ${fb}, blask))

    if gwiazda > 0.0:
        bloom_pass(0.0, 1.02, "★", rgb(${sr}, ${sg}, ${sb}, 1.25 * gwiazda))

    return f"{ODBIORCA} — {RODZINA}"`;
  }

  return `# ${filename} — Generative 3D ASCII Shader
from math import sin, cos, sqrt, tau

RECIPIENT  = "${safeName}"
DEDICATION = ${DEDICATION_TOKEN}
PHRASE     = "${phrase}"

THEME      = "${palette.id}"
SPIN       = 24.0   # deg/s around vertical Y-axis
DURATION   = 30.0   # timeline loop (seconds)
BG_HEX     = "#050508"

def clamp(x, lo=0.0, hi=1.0):
    return lo if x < lo else (hi if x > hi else x)

def ramp(t, t0, t1):
    return clamp((t - t0) / max(1e-5, t1 - t0))

def ease(x):
    c = clamp(x)
    return 1.0 - (1.0 - c) ** 3

def smooth(a, b, t):
    k = clamp((t - a) / max(1e-5, b - a))
    return k * k * (3.0 - 2.0 * k)

def rgb(r, g, b, glow=1.0):
    return (int(r * glow), int(g * glow), int(b * glow))

def project_3d(x, y, z, theta, cam_z=3.25):
    rx =  x * cos(theta) + z * sin(theta)
    rz = -x * sin(theta) + z * cos(theta)
    w  = 1.0 / (cam_z - rz)
    return rx * w, y * w, rz

def render_frame(t, zbuf):
    theta = (SPIN * t) * (tau / 360.0)
    trunk_k = ease(ramp(t, 0.0, 1.3))
    bough_k = ease(ramp(t, 0.8, 4.8))
    star_k  = smooth(5.1, 6.4, t)
    gifts_k = smooth(5.9, 7.4, t)

    for i in range(680):
        h = 1.0 - sqrt(1.0 - (i + 0.5) / 680.0)
        if h > bough_k:
            continue
        r = 0.76 * ((1.0 - h) ** 0.9) * (0.78 + 0.3 * ((h * 7) % 1))
        phi = i * 2.39996323
        sx, sy, depth = project_3d(cos(phi) * r, -0.76 + h * 1.68, sin(phi) * r, theta)

        if depth > zbuf[sx, sy]:
            zbuf[sx, sy] = depth
            glyph = PHRASE[i % len(PHRASE)] if i % 4 == 0 else "#@%*+o."[i % 7]
            shade = 0.42 + 0.72 * clamp((depth + 0.8) / 1.6)
            bloom_pass(sx, sy, glyph, rgb(${fr}, ${fg}, ${fb}, shade))

    if star_k > 0.0:
        bloom_pass(0.0, 1.02, "★", rgb(${sr}, ${sg}, ${sb}, 1.25 * star_k))

    return DEDICATION if gifts_k > 0.5 else RECIPIENT`;
}

/**
 * Safely tokenizes and syntax-highlights a single line of Python without any XSS risk.
 */
function highlightPythonLine(line: string): string {
  const tokenRegex =
    /(#.*$)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b(\d+(?:\.\d+)?(?:e-?\d+)?)\b|\b([A-Z_][A-Z0-9_]{2,})\b|\b([a-zA-Z_][a-zA-Z0-9_]*)\b/g;

  let result = '';
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      result += escapeHtml(line.slice(lastIndex, match.index));
    }

    const [full, comment, strLit, numLit, constId, ident] = match;
    const safeText = escapeHtml(full);

    if (comment !== undefined) {
      result += `<span class="tok-comment">${safeText}</span>`;
    } else if (strLit !== undefined) {
      result += `<span class="tok-string">${safeText}</span>`;
    } else if (numLit !== undefined) {
      result += `<span class="tok-number">${safeText}</span>`;
    } else if (constId !== undefined) {
      result += `<span class="tok-const">${safeText}</span>`;
    } else if (ident !== undefined) {
      if (PY_KEYWORDS.has(ident)) {
        result += `<span class="tok-kw">${safeText}</span>`;
      } else if (PY_BUILTINS.has(ident)) {
        result += `<span class="tok-fn">${safeText}</span>`;
      } else {
        result += safeText;
      }
    } else {
      result += safeText;
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < line.length) {
    result += escapeHtml(line.slice(lastIndex));
  }

  return result || '&nbsp;';
}

export type CodePanelPhase = 'intro' | 'typing-dedication' | 'reading-hold' | 'resumed';

export interface CodePanelCallbacks {
  onDedicationPauseChange?: (isPausedForReading: boolean) => void;
}

export class CodePanel {
  private readonly root: HTMLElement;
  private readonly filenameEl: HTMLElement;
  private readonly statusTextEl: HTMLElement;
  private readonly timerEl: HTMLElement;
  private readonly scrollerEl: HTMLElement;
  private readonly codeLinesEl: HTMLElement;

  private lineEls: HTMLElement[] = [];
  private dedicationLineIdx = 4;
  private dedicationLineEl: HTMLElement | null = null;
  private dedicationTypedEl: HTMLElement | null = null;
  private dedicationCursorEl: HTMLElement | null = null;

  private targetDedicationText = '';
  private phase: CodePanelPhase = 'intro';
  private typeTimerId: number | null = null;
  private resumeElapsedAnchor = 0;
  private lastKnownElapsed = 0;

  private activeLineIdx = -1;
  private userScrollHoldUntil = 0;
  private isProgrammaticScroll = false;
  private callbacks: CodePanelCallbacks;

  constructor(
    container: HTMLElement,
    initialConfig: RecipientConfig,
    callbacks: CodePanelCallbacks = {},
  ) {
    this.callbacks = callbacks;
    this.root = document.createElement('section');
    this.root.className = 'code-panel';
    this.root.setAttribute('aria-label', 'Live executing holiday script');

    this.root.innerHTML = `
      <header class="code-header">
        <div class="code-file-group">
          <span class="code-file-icon" aria-hidden="true">⌘</span>
          <span class="code-filename"></span>
        </div>
        <div class="code-status-group">
          <span class="status-pill">
            <span class="status-dot" aria-hidden="true"></span>
            <span class="status-text">running</span>
          </span>
          <span class="code-timer">0.0s / 30s</span>
        </div>
      </header>
      <div class="code-scroller" tabindex="0">
        <pre class="code-pre"><code class="code-lines"></code></pre>
      </div>
    `;

    this.filenameEl = this.root.querySelector('.code-filename')!;
    this.statusTextEl = this.root.querySelector('.status-text')!;
    this.timerEl = this.root.querySelector('.code-timer')!;
    this.scrollerEl = this.root.querySelector('.code-scroller')!;
    this.codeLinesEl = this.root.querySelector('.code-lines')!;

    this.scrollerEl.addEventListener(
      'touchstart',
      () => {
        this.userScrollHoldUntil = performance.now() + 4500;
      },
      { passive: true },
    );

    this.scrollerEl.addEventListener(
      'wheel',
      () => {
        if (!this.isProgrammaticScroll) {
          this.userScrollHoldUntil = performance.now() + 4500;
        }
      },
      { passive: true },
    );

    container.appendChild(this.root);
    this.updateConfig(initialConfig);
  }

  public dispose(): void {
    this.clearTimers();
  }

  public updateConfig(config: RecipientConfig): void {
    const palette = THEMES[config.theme] ?? THEMES.classic;
    this.root.style.setProperty('--theme-accent', palette.accentHex);

    this.filenameEl.textContent =
      config.lang === 'pl'
        ? `wesolych_swiat_${buildScriptFilename(config.name).replace(/^merry_christmas_/, '')}`
        : buildScriptFilename(config.name);

    const fullDedication = config.familyBanner
      ? `${config.message}\n✦ ${config.familyBanner}`
      : config.message;
    this.targetDedicationText = fullDedication;

    const codeSource = generatePersonalizedCode(config);
    const lines = codeSource.split('\n');
    this.dedicationLineIdx = -1;

    const htmlLines = lines
      .map((line, idx) => {
        const lineNum = String(idx + 1).padStart(2, ' ');
        if (line.includes(DEDICATION_TOKEN)) {
          this.dedicationLineIdx = idx;
          const varName = line.split('=')[0].trim();
          return (
            `<div class="code-line code-line--dedication" data-line="${idx}">` +
            `<span class="line-num">${lineNum}</span>` +
            `<span class="line-content line-content--wrap">` +
            `<span class="tok-const">${escapeHtml(varName)}</span> = ` +
            `<span class="tok-string">"""<span class="dedication-live-typed"></span>` +
            `<span class="dedication-live-cursor" aria-hidden="true">▍</span>"""</span>` +
            `</span></div>`
          );
        }
        return `<div class="code-line" data-line="${idx}"><span class="line-num">${lineNum}</span><span class="line-content">${highlightPythonLine(line)}</span></div>`;
      })
      .join('');

    this.codeLinesEl.innerHTML = htmlLines;
    this.lineEls = Array.from(this.codeLinesEl.querySelectorAll('.code-line'));
    this.dedicationLineEl =
      this.dedicationLineIdx >= 0 ? this.lineEls[this.dedicationLineIdx] : null;
    this.dedicationTypedEl = this.codeLinesEl.querySelector('.dedication-live-typed');
    this.dedicationCursorEl = this.codeLinesEl.querySelector('.dedication-live-cursor');
    this.activeLineIdx = -1;

    this.resetAndStartSequence();
  }

  public resetScroll(): void {
    this.userScrollHoldUntil = 0;
    this.scrollerEl.scrollTop = 0;
    this.resetAndStartSequence();
  }

  private clearTimers(): void {
    if (this.typeTimerId !== null) {
      window.clearTimeout(this.typeTimerId);
      this.typeTimerId = null;
    }
  }

  private resetAndStartSequence(): void {
    this.clearTimers();
    this.statusTextEl.textContent = 'running';

    if (!this.dedicationTypedEl || this.dedicationLineIdx < 0) {
      // Custom code override without DEDICATION_TOKEN: run normal continuous scroll
      this.phase = 'resumed';
      this.resumeElapsedAnchor = 0;
      this.callbacks.onDedicationPauseChange?.(false);
      return;
    }

    this.phase = 'intro';
    this.dedicationTypedEl.textContent = '';
    this.dedicationCursorEl?.classList.remove('is-done');
    this.callbacks.onDedicationPauseChange?.(false);
  }

  private beginDedicationTypewriter(): void {
    if (this.phase !== 'intro') return;
    this.phase = 'typing-dedication';
    this.statusTextEl.textContent = 'typing...';

    // Pause the main timeline progression so the animation waits while user reads their dedication!
    this.callbacks.onDedicationPauseChange?.(true);
    this.setActiveLine(this.dedicationLineIdx);

    const chars = Array.from(this.targetDedicationText);
    let idx = 0;

    const step = (): void => {
      if (!this.dedicationTypedEl) return;

      if (idx < chars.length) {
        const ch = chars[idx];
        idx++;
        this.dedicationTypedEl.textContent = chars.slice(0, idx).join('');
        this.keepDedicationVisible();

        let delay = 29;
        if (ch === '.' || ch === '!' || ch === '?') {
          delay = 250;
        } else if (ch === ',' || ch === ':' || ch === '\n') {
          delay = 130;
        }

        this.typeTimerId = window.setTimeout(step, delay);
        return;
      }

      // Finished typing! Hold for 2.8 seconds so recipient comfortably finishes reading
      this.phase = 'reading-hold';
      this.dedicationCursorEl?.classList.add('is-done');
      this.keepDedicationVisible();

      this.typeTimerId = window.setTimeout(() => {
        this.phase = 'resumed';
        this.statusTextEl.textContent = 'running';
        this.resumeElapsedAnchor = this.lastKnownElapsed;
        this.callbacks.onDedicationPauseChange?.(false);
        this.typeTimerId = null;
      }, 2800);
    };

    this.typeTimerId = window.setTimeout(step, 180);
  }

  private keepDedicationVisible(): void {
    if (!this.dedicationLineEl || performance.now() < this.userScrollHoldUntil) {
      return;
    }
    const lineTop = this.dedicationLineEl.offsetTop;
    const lineBottom = lineTop + this.dedicationLineEl.offsetHeight;
    const viewH = this.scrollerEl.clientHeight;

    // Anchor top of DEDYKACJA near top of editor; if taller than viewport, track latest typed bottom line
    let targetTop = Math.max(0, lineTop - 10);
    if (this.dedicationLineEl.offsetHeight > viewH - 18) {
      targetTop = Math.max(0, lineBottom - viewH + 14);
    }

    this.isProgrammaticScroll = true;
    this.scrollerEl.scrollTop += (targetTop - this.scrollerEl.scrollTop) * 0.28;
    this.isProgrammaticScroll = false;
  }

  private setActiveLine(idx: number): void {
    if (idx === this.activeLineIdx || idx < 0 || idx >= this.lineEls.length) {
      return;
    }
    if (this.activeLineIdx >= 0 && this.activeLineIdx < this.lineEls.length) {
      this.lineEls[this.activeLineIdx].classList.remove('is-active');
    }
    this.lineEls[idx].classList.add('is-active');
    this.activeLineIdx = idx;
  }

  public syncTimeline(elapsed: number, duration: number): void {
    this.lastKnownElapsed = elapsed;
    this.timerEl.textContent = `${elapsed.toFixed(1)}s / ${Math.round(duration)}s`;

    const totalLines = this.lineEls.length;
    if (totalLines === 0) return;

    // Phase 1: Step smoothly from line 0 down to DEDICATION / DEDYKACJA over first ~1.3s
    if (this.phase === 'intro') {
      const introProgress = Math.min(1, elapsed / 1.3);
      const lineIdx = Math.min(
        this.dedicationLineIdx,
        Math.floor(introProgress * (this.dedicationLineIdx + 1)),
      );
      this.setActiveLine(lineIdx);
      this.keepDedicationVisible();

      if (elapsed >= 1.3) {
        this.beginDedicationTypewriter();
      }
      return;
    }

    // Phase 2: Paused on DEDICATION / DEDYKACJA while message types out & recipient reads
    if (this.phase === 'typing-dedication' || this.phase === 'reading-hold') {
      this.setActiveLine(this.dedicationLineIdx);
      this.keepDedicationVisible();
      return;
    }

    // Phase 3: Resumed! Continue smooth execution scroll from DEDICATION to bottom of script
    const remainingDuration = Math.max(6, duration - this.resumeElapsedAnchor);
    let postElapsed = elapsed - this.resumeElapsedAnchor;
    if (postElapsed < 0) {
      // Timeline wrapped around 30s loop after first read: cycle smoothly across full script
      postElapsed = elapsed;
    }

    let progress = 0;
    const startLineRatio =
      this.dedicationLineIdx >= 0 ? this.dedicationLineIdx / totalLines : 0;

    if (postElapsed < remainingDuration - 2.2) {
      const k = Math.min(1, postElapsed / Math.max(1, remainingDuration - 2.2));
      progress = startLineRatio + k * (1 - startLineRatio);
    } else {
      const tail = (postElapsed - (remainingDuration - 2.2)) / 2.2;
      progress = Math.max(0, 1.0 - tail);
    }

    const targetIdx = Math.min(
      totalLines - 1,
      Math.max(0, Math.floor(progress * totalLines)),
    );
    this.setActiveLine(targetIdx);

    if (performance.now() < this.userScrollHoldUntil) {
      return;
    }

    const maxScroll =
      this.scrollerEl.scrollHeight - this.scrollerEl.clientHeight;
    if (maxScroll > 2) {
      const desiredScroll = maxScroll * Math.min(1, Math.max(0, progress));
      const current = this.scrollerEl.scrollTop;
      this.isProgrammaticScroll = true;
      this.scrollerEl.scrollTop = current + (desiredScroll - current) * 0.085;
      this.isProgrammaticScroll = false;
    }
  }
}
