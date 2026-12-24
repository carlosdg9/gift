import { RECIPIENTS } from '../data/recipients';
import { THEME_LIST } from '../data/themes';
import type { RecipientConfig, ThemeId } from '../types';
import { buildShareableUrl } from '../utils/urlCodec';
import { RecipientView } from './recipientView';

export class BuilderView {
  private readonly root: HTMLElement;
  private previewView: RecipientView | null = null;
  private state: RecipientConfig;
  private customTreeEdited = false;

  constructor(container: HTMLElement, initialConfig: RecipientConfig) {
    this.state = { ...initialConfig };

    this.root = document.createElement('div');
    this.root.className = 'builder-layout';

    const slugLinksHtml = Object.entries(RECIPIENTS)
      .map(
        ([slug, rec]) =>
          `<a class="slug-chip" href="?p=${encodeURIComponent(slug)}" target="_blank" rel="noopener">?p=${slug} <span>(${rec.theme})</span></a>`,
      )
      .join('');

    const themeCardsHtml = THEME_LIST.map(
      (t) => `
        <button
          type="button"
          class="theme-card ${t.id === this.state.theme ? 'is-selected' : ''}"
          data-theme="${t.id}"
        >
          <span class="theme-swatches">
            <span class="swatch" style="background:${t.accentHex}"></span>
            <span class="swatch" style="background:${t.secondaryHex}"></span>
          </span>
          <span class="theme-meta">
            <span class="theme-name">${t.label}</span>
            <span class="theme-desc">${t.tagline}</span>
          </span>
        </button>
      `,
    ).join('');

    this.root.innerHTML = `
      <aside class="builder-panel">
        <div class="builder-header">
          <div class="builder-badge">PRIVATE LINK STUDIO</div>
          <h1 class="builder-title">3D ASCII Holiday Gift Builder</h1>
          <p class="builder-subtitle">
            Craft a personalized 3D glowing ASCII tree &amp; live code message. Everything encodes directly into a self-contained shareable link.
          </p>
        </div>

        <form class="builder-form" autocomplete="off">
          <label class="field-group">
            <span class="field-label">Recipient Name</span>
            <input
              type="text"
              name="name"
              maxlength="48"
              class="field-input"
              placeholder="e.g. Maria"
            />
          </label>

          <label class="field-group">
            <span class="field-label">ASCII Foliage Phrase <small>(woven into the 3D tree)</small></span>
            <input
              type="text"
              name="treeText"
              maxlength="80"
              class="field-input"
              placeholder="e.g. MERRY CHRISTMAS MARIA"
            />
          </label>

          <label class="field-group">
            <span class="field-label">Dedication Message</span>
            <textarea
              name="message"
              rows="3"
              maxlength="500"
              class="field-textarea"
              placeholder="Write a warm holiday note..."
            ></textarea>
          </label>

          <div class="field-group">
            <span class="field-label">Visual Theme Variant (5 Presets)</span>
            <div class="theme-grid">
              ${themeCardsHtml}
            </div>
          </div>

          <label class="toggle-row">
            <input type="checkbox" name="music" class="toggle-checkbox" />
            <span class="toggle-text">
              <strong>Procedural Holiday Chimes</strong>
              <small>Gentle Web Audio music-box melody unlocked when recipient taps</small>
            </span>
          </label>

          <details class="advanced-box">
            <summary>Optional: Custom Code Snippet Override</summary>
            <textarea
              name="customCode"
              rows="5"
              maxlength="2400"
              class="field-textarea field-textarea--mono"
              placeholder="Leave blank to auto-generate personalized Python shader code..."
            ></textarea>
          </details>

          <div class="share-box">
            <label class="field-label">Generated Self-Contained URL</label>
            <input type="text" class="field-input share-url-output" readonly />
            <div class="action-buttons">
              <button type="button" class="btn-primary btn-copy">
                Copy Personalized Link
              </button>
              <a class="btn-secondary btn-whatsapp" target="_blank" rel="noopener">
                WhatsApp
              </a>
              <a class="btn-secondary btn-open" target="_blank" rel="noopener">
                Open ↗
              </a>
            </div>
          </div>

          <div class="presets-footer">
            <span class="field-label">Predefined Slugs (<code>src/data/recipients.ts</code>)</span>
            <div class="slug-list">${slugLinksHtml}</div>
          </div>
        </form>
      </aside>

      <section class="builder-preview-pane">
        <div class="preview-toolbar">
          <span class="preview-label">Live Mobile Preview (60 FPS Canvas)</span>
          <button type="button" class="btn-ghost btn-replay-preview">↻ Replay Intro</button>
        </div>
        <div class="phone-bezel">
          <div class="phone-notch" aria-hidden="true"></div>
          <div class="phone-screen"></div>
        </div>
      </section>
    `;

    container.appendChild(this.root);

    const screenEl = this.root.querySelector<HTMLElement>('.phone-screen')!;
    this.previewView = new RecipientView(screenEl, this.state, {
      embeddedPreview: true,
    });

    this.populateInputsAndBind();
    this.refreshShareOutputs();
  }

  private populateInputsAndBind(): void {
    const form = this.root.querySelector<HTMLFormElement>('.builder-form')!;
    const nameInput = form.elements.namedItem('name') as HTMLInputElement;
    const treeInput = form.elements.namedItem('treeText') as HTMLInputElement;
    const msgInput = form.elements.namedItem('message') as HTMLTextAreaElement;
    const musicInput = form.elements.namedItem('music') as HTMLInputElement;
    const codeInput = form.elements.namedItem('customCode') as HTMLTextAreaElement;

    nameInput.value = this.state.name;
    treeInput.value =
      this.state.treeText ?? `MERRY CHRISTMAS ${this.state.name.toUpperCase()}`;
    msgInput.value = this.state.message;
    musicInput.checked = this.state.music !== false;
    codeInput.value = this.state.customCode ?? '';

    form.addEventListener('submit', (e) => e.preventDefault());

    nameInput.addEventListener('input', () => {
      this.state.name = nameInput.value;
      if (!this.customTreeEdited) {
        const autoPhrase = `MERRY CHRISTMAS ${(nameInput.value || 'FRIEND').trim().toUpperCase()}`;
        treeInput.value = autoPhrase;
        this.state.treeText = autoPhrase;
      }
      this.pushPreviewUpdate(false);
    });

    treeInput.addEventListener('input', () => {
      this.customTreeEdited = treeInput.value.trim().length > 0;
      this.state.treeText = treeInput.value;
      this.pushPreviewUpdate(false);
    });

    msgInput.addEventListener('input', () => {
      this.state.message = msgInput.value;
      this.pushPreviewUpdate(false);
    });

    musicInput.addEventListener('change', () => {
      this.state.music = musicInput.checked;
      this.pushPreviewUpdate(false);
    });

    codeInput.addEventListener('input', () => {
      this.state.customCode = codeInput.value.trim() ? codeInput.value : undefined;
      this.pushPreviewUpdate(false);
    });

    const themeButtons = Array.from(
      this.root.querySelectorAll<HTMLButtonElement>('.theme-card'),
    );
    themeButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextTheme = btn.dataset.theme as ThemeId;
        this.state.theme = nextTheme;
        themeButtons.forEach((b) =>
          b.classList.toggle('is-selected', b === btn),
        );
        this.pushPreviewUpdate(true);
      });
    });

    const copyBtn = this.root.querySelector<HTMLButtonElement>('.btn-copy')!;
    const urlOutput =
      this.root.querySelector<HTMLInputElement>('.share-url-output')!;

    copyBtn.addEventListener('click', async () => {
      const url = buildShareableUrl(this.state);
      urlOutput.value = url;
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        urlOutput.focus();
        urlOutput.select();
        document.execCommand('copy');
      }
      const prevText = copyBtn.textContent;
      copyBtn.textContent = 'Copied Personalized Link! ✓';
      copyBtn.classList.add('is-copied');
      window.setTimeout(() => {
        copyBtn.textContent = prevText;
        copyBtn.classList.remove('is-copied');
      }, 2200);
    });

    const replayBtn = this.root.querySelector<HTMLButtonElement>(
      '.btn-replay-preview',
    )!;
    replayBtn.addEventListener('click', () => {
      this.previewView?.replay();
    });
  }

  private pushPreviewUpdate(restartAnimation: boolean): void {
    this.previewView?.updateConfig({ ...this.state }, restartAnimation);
    this.refreshShareOutputs();
  }

  private refreshShareOutputs(): void {
    const url = buildShareableUrl(this.state);
    const urlOutput =
      this.root.querySelector<HTMLInputElement>('.share-url-output')!;
    const openLink =
      this.root.querySelector<HTMLAnchorElement>('.btn-open')!;
    const waLink =
      this.root.querySelector<HTMLAnchorElement>('.btn-whatsapp')!;

    urlOutput.value = url;
    openLink.href = url;

    const recipientLabel = this.state.name.trim() || 'you';
    const shareText = `✨ I made a special 3D holiday tree in code for ${recipientLabel}: ${url}`;
    waLink.href = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  }
}
