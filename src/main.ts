import './styles/main.css';
import type { HolidayChimeSynth } from './audio/chimeSynth';
import { BuilderView } from './components/builderView';
import { PolishGateView } from './components/polishGateView';
import { RecipientView } from './components/recipientView';
import {
  findPolishPersonBySlug,
  toRecipientConfig,
  type PolishPerson,
} from './data/polishFamily';
import { resolveCurrentRoute } from './utils/urlCodec';

function launchPolishPerson(
  appEl: HTMLElement,
  person: PolishPerson,
  primedSynth?: HolidayChimeSynth,
): void {
  document.title = `${person.greeting} ✨ Wesołych Świąt`;
  new RecipientView(appEl, toRecipientConfig(person), {
    primedSynth,
    autoStartAudio: Boolean(primedSynth),
  });
}

function bootstrap(): void {
  const appEl = document.getElementById('app');
  if (!appEl) return;

  const route = resolveCurrentRoute(window.location.search);

  if (route.mode === 'create') {
    document.body.classList.add('is-builder-mode');
    document.title = 'Holiday Link Studio — 3D ASCII Tree Builder';
    new BuilderView(appEl, route.recipient);
    return;
  }

  document.body.classList.remove('is-builder-mode');

  // Prevent elastic pull-to-refresh / rubber-band bounce outside scrollable panels on iOS Safari
  document.addEventListener(
    'touchmove',
    (e) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.closest('.code-scroller') || target.closest('.pl-gate-card'))
      ) {
        return;
      }
      e.preventDefault();
    },
    { passive: false },
  );

  if (route.mode === 'pl-gate') {
    document.title = 'Wesołych Świąt ✨ Świąteczna Kartka';
    new PolishGateView(appEl, {
      onSelectPerson: (person, primedSynth) => {
        launchPolishPerson(appEl, person, primedSynth);
      },
    });
    return;
  }

  if (route.recipient.lang === 'pl' && route.slug) {
    const person = findPolishPersonBySlug(route.slug);
    if (person) {
      launchPolishPerson(appEl, person);
      return;
    }
  }

  const recipientName = route.recipient.name?.trim();
  if (recipientName && recipientName.toLowerCase() !== 'friend') {
    document.title = `For ${recipientName} ✨ Happy Holidays`;
  }

  new RecipientView(appEl, route.recipient);
}

bootstrap();
