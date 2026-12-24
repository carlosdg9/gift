import {
  findPolishPersonBySlug,
  toRecipientConfig,
} from '../data/polishFamily';
import { DEFAULT_RECIPIENT, RECIPIENTS } from '../data/recipients';
import { isValidThemeId } from '../data/themes';
import type { RecipientConfig, ResolvedRoute } from '../types';

interface CompactPayload {
  n?: string; // name
  m?: string; // message
  t?: string; // theme
  x?: string; // treeText
  s?: number; // music (1 | 0)
  c?: string; // customCode
  // Full field aliases also accepted for manual payloads
  name?: string;
  message?: string;
  theme?: string;
  treeText?: string;
  music?: boolean;
  customCode?: string;
}

const MAX_NAME_LEN = 48;
const MAX_MESSAGE_LEN = 500;
const MAX_TREE_TEXT_LEN = 80;
const MAX_CUSTOM_CODE_LEN = 2400;

function sanitizeText(input: unknown, maxLen: number, fallback = ''): string {
  if (typeof input !== 'string') return fallback;
  const cleaned = input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
  return cleaned.length > 0 ? cleaned.slice(0, maxLen) : fallback;
}

/**
 * Encodes a RecipientConfig into a compact URL-safe Base64 string (`?d=...`).
 * Handles full Unicode (accents, emojis, CJK) cleanly via UTF-8 TextEncoder.
 */
export function encodeRecipientPayload(config: RecipientConfig): string {
  const payload: CompactPayload = {
    n: sanitizeText(config.name, MAX_NAME_LEN, DEFAULT_RECIPIENT.name),
    m: sanitizeText(config.message, MAX_MESSAGE_LEN, DEFAULT_RECIPIENT.message),
    t: config.theme,
  };

  const trimmedTree = sanitizeText(config.treeText, MAX_TREE_TEXT_LEN);
  if (trimmedTree) {
    payload.x = trimmedTree;
  }

  payload.s = config.music === false ? 0 : 1;

  const trimmedCode =
    typeof config.customCode === 'string'
      ? config.customCode.trim().slice(0, MAX_CUSTOM_CODE_LEN)
      : '';
  if (trimmedCode) {
    payload.c = trimmedCode;
  }

  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }

  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

/**
 * Decodes a URL-safe Base64 string (`?d=...`) back into a validated RecipientConfig.
 */
export function decodeRecipientPayload(encoded: string): RecipientConfig | null {
  try {
    if (!encoded || encoded.length > 6000) return null;

    const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (normalized.length % 4)) % 4;
    const padded = normalized + '='.repeat(padLen);

    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    const json = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    const raw = JSON.parse(json) as CompactPayload;
    if (!raw || typeof raw !== 'object') return null;

    const name = sanitizeText(raw.n ?? raw.name, MAX_NAME_LEN, DEFAULT_RECIPIENT.name);
    const message = sanitizeText(
      raw.m ?? raw.message,
      MAX_MESSAGE_LEN,
      DEFAULT_RECIPIENT.message,
    );
    const rawTheme = raw.t ?? raw.theme;
    const theme = isValidThemeId(rawTheme) ? rawTheme : DEFAULT_RECIPIENT.theme;
    const treeText = sanitizeText(
      raw.x ?? raw.treeText,
      MAX_TREE_TEXT_LEN,
      `MERRY CHRISTMAS ${name.toUpperCase()}`,
    );

    const music =
      typeof raw.s === 'number'
        ? raw.s !== 0
        : typeof raw.music === 'boolean'
          ? raw.music
          : true;

    const customCodeRaw = raw.c ?? raw.customCode;
    const customCode =
      typeof customCodeRaw === 'string' && customCodeRaw.trim().length > 0
        ? customCodeRaw.slice(0, MAX_CUSTOM_CODE_LEN)
        : undefined;

    return {
      name,
      message,
      theme,
      treeText,
      music,
      customCode,
    };
  } catch {
    return null;
  }
}

/**
 * Resolves the current browser URL query string into either:
 * - Private link builder (`?mode=create` or `?modo=crear`)
 * - Encoded self-contained link (`?d=<base64url>`)
 * - Predefined recipient slug (`?p=<slug>`)
 * - Default recipient fallback
 */
export function resolveCurrentRoute(search: string = window.location.search): ResolvedRoute {
  const params = new URLSearchParams(search);

  const modeParam = (params.get('mode') ?? params.get('modo') ?? '').toLowerCase();
  if (modeParam === 'create' || modeParam === 'crear') {
    const prefillEncoded = params.get('d');
    const prefillDecoded = prefillEncoded ? decodeRecipientPayload(prefillEncoded) : null;
    return {
      mode: 'create',
      slug: null,
      recipient: prefillDecoded ?? {
        name: 'Maria',
        message: 'May your holidays shine bright with joy, warmth, and unforgettable moments!',
        theme: 'classic',
        treeText: 'MERRY CHRISTMAS MARIA',
        music: true,
      },
    };
  }

  const langParam = (params.get('lang') ?? '').toLowerCase();
  const plParam = params.get('pl');
  if (langParam === 'pl' || plParam === '1' || plParam === 'true') {
    const plSlug = params.get('p');
    if (plSlug) {
      const person = findPolishPersonBySlug(plSlug);
      if (person) {
        return {
          mode: 'view',
          slug: person.slug,
          recipient: toRecipientConfig(person),
        };
      }
    }
    return {
      mode: 'pl-gate',
      slug: null,
      recipient: {
        ...DEFAULT_RECIPIENT,
        lang: 'pl',
        treeText: 'WESOŁYCH ŚWIĄT',
      },
    };
  }

  const encodedParam = params.get('d');
  if (encodedParam) {
    const decoded = decodeRecipientPayload(encodedParam);
    if (decoded) {
      return {
        mode: 'view',
        slug: null,
        recipient: decoded,
      };
    }
  }

  const slugParam = params.get('p');
  if (slugParam) {
    const cleanSlug = slugParam.trim().toLowerCase();
    const match = RECIPIENTS[cleanSlug];
    if (match) {
      return {
        mode: 'view',
        slug: cleanSlug,
        recipient: {
          ...match,
          treeText:
            match.treeText && match.treeText.trim().length > 0
              ? match.treeText
              : `MERRY CHRISTMAS ${match.name.toUpperCase()}`,
        },
      };
    }
  }

  return {
    mode: 'view',
    slug: null,
    recipient: { ...DEFAULT_RECIPIENT },
  };
}

/**
 * Builds a clean shareable personalized URL using the current origin & pathname.
 */
export function buildShareableUrl(config: RecipientConfig): string {
  const encoded = encodeRecipientPayload(config);
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('d', encoded);
  return url.toString();
}

/**
 * Builds a clean python filename from the recipient's name (e.g., `merry_christmas_ana.py`).
 */
export function buildScriptFilename(name: string): string {
  const slug = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

  if (!slug || slug === 'friend') {
    return 'glowing_tree.py';
  }
  return `merry_christmas_${slug.slice(0, 20)}.py`;
}
