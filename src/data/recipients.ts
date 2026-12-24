import type { RecipientConfig } from '../types';

/**
 * Default configuration shown when visiting the root URL without `?p=` or `?d=` parameters.
 */
export const DEFAULT_RECIPIENT: RecipientConfig = {
  name: 'Friend',
  message: 'Wishing you warmth, bright moments, and an unforgettable new year ahead.',
  theme: 'classic',
  treeText: 'MERRY CHRISTMAS',
  music: true,
};

/**
 * Editable recipient dictionary mapped by clean URL slugs.
 *
 * Example URLs:
 *   https://yourdomain.com/?p=maria
 *   https://yourdomain.com/?p=carlos
 *   https://yourdomain.com/?p=ana
 *   https://yourdomain.com/?p=alex
 *   https://yourdomain.com/?p=elena
 */
export const RECIPIENTS: Record<string, RecipientConfig> = {
  maria: {
    name: 'Maria',
    message: 'May your holidays shine bright with laughter, peace, and magical moments!',
    theme: 'classic',
    treeText: 'MERRY CHRISTMAS MARIA',
    music: true,
  },

  carlos: {
    name: 'Carlos',
    message: 'Here is to bold builds, great adventures, and an extraordinary year ahead!',
    theme: 'cyberpunk',
    treeText: 'HAPPY HOLIDAYS CARLOS',
    music: true,
  },

  ana: {
    name: 'Ana',
    message: 'Sending you cozy winter nights, golden light, and endless joy this season.',
    theme: 'gold',
    treeText: 'MERRY CHRISTMAS ANA',
    music: true,
  },

  alex: {
    name: 'Alex',
    message: 'Wishing you clear skies, northern lights, and inspiration all through the new year.',
    theme: 'aurora',
    treeText: 'LET IT SNOW ALEX',
    music: true,
  },

  elena: {
    name: 'Elena',
    message: 'May every day of the coming year bloom with beauty, kindness, and happiness.',
    theme: 'sakura',
    treeText: 'FELIZ NAVIDAD ELENA',
    music: true,
  },
};
