import type { MusicStyle, RecipientConfig, ThemeId } from '../types';

export interface PolishPerson {
  slug: string;
  displayName: string;
  greeting: string;
  gender: 'm' | 'f';
  familyBanner: string;
  exactNames: readonly string[];
  aliases: readonly string[];
  confirmPrompt: string;
  message: string;
  theme: ThemeId;
  treeText: string;
  musicStyle?: MusicStyle;
}

export const POLISH_FAMILY: readonly PolishPerson[] = [
  {
    slug: 'miko',
    displayName: 'Miko',
    greeting: 'Bro!',
    gender: 'm',
    familyBanner: 'Wesołych Świąt, Rodzino Rzeźnicki!',
    exactNames: [],
    aliases: ['mikolaj', 'miko', 'mikson', 'miki', 'odyn', 'odin'],
    confirmPrompt:
      'Czy to Ty, maszyno, niszczycielu konstelacji i galaktyk, obrońco siedmiu światów z mocą Odyna?! Co tam, szefie?!',
    message:
      'Bracie, wielkie dzięki za te wszystkie lata przyjaźni. Chcę Ci tylko powiedzieć, że idziesz świetną drogą i życie szykuje dla Ciebie niesamowitą przyszłość. Szkoda, że nie ma mnie teraz z Tobą na świątecznego przytulasa, ale wiesz, przesyłam Ci uścisk prosto z serca. Ciesz się rodziną, kochaj ich mocno i ucałuj Pacusia oraz panią Funię :)',
    theme: 'cyberpunk',
    treeText: 'WESOŁYCH ŚWIĄT',
  },
  {
    slug: 'zuzia',
    displayName: 'Zuzia',
    greeting: 'Kochana Zuziu',
    gender: 'f',
    familyBanner: 'Wesołych Świąt, Rodzino Rzeźnicki!',
    exactNames: ['zuzanna', 'zuzia'],
    aliases: ['zuza', 'zuzka', 'zuz'],
    confirmPrompt: 'Czy to Ty, Kochana Zuziu?',
    message:
      'Hej Zuziu! Ściskam Cię mocno i życzę Ci wszystkiego, co najlepsze, żebyś mogła w pełni cieszyć się swoimi projektami i sukcesami. Mam nadzieję, że spędzisz dziś cudowne Święta z rodziną... i nie zapomnij hiszpańskiego, dobra? haha Trzymaj się ciepło!',
    theme: 'sakura',
    treeText: 'WESOŁYCH ŚWIĄT',
  },
  {
    slug: 'kuba',
    displayName: 'Kuba',
    greeting: 'Bro!',
    gender: 'm',
    familyBanner: 'Wesołych Świąt, Rodzino Rzeźnicki!',
    exactNames: ['jakub', 'kuba'],
    aliases: ['kubus', 'kubi', 'papi'],
    confirmPrompt: 'Czy to Ty, Kuba?',
    message:
      '„Qué pasa papi!” Stary, życzę Ci spokojnych, totalnie bezstresowych Świąt, wiesz, na pełnym luzie, w gronie rodziny, która niedługo powiększy się o nową małą osóbkę. Życzę Wam mnóstwo szczęścia razem. Mocny uścisk, bro!',
    theme: 'aurora',
    treeText: 'WESOŁYCH ŚWIĄT',
  },
  {
    slug: 'karol',
    displayName: 'Karol',
    greeting: 'Kochany Karolu',
    gender: 'm',
    familyBanner: 'Wesołych Świąt, Rodzino Rzeźnicki!',
    exactNames: ['karol'],
    aliases: ['karolek', 'carlitos'],
    confirmPrompt: 'Czy to Ty, Kochany Karolu?',
    message:
      'Carlitos!!!! Bardzo się cieszę, że mogę zostawić Ci ten mały prezent i życzyć Wesołych Świąt. Ściskam Cię mocno z Hiszpanii i mam nadzieję, że niedługo wpadnę na kolejną przygodę z kablami, internetem albo czymkolwiek, co trzeba będzie ogarnąć, bo ja zawsze świetnie się bawię przy naprawianiu różnych rzeczy. Daj znać, jak będziesz potrzebował wsparcia, zawsze chętnie pomogę!',
    theme: 'classic',
    treeText: 'WESOŁYCH ŚWIĄT',
  },
  {
    slug: 'kasia',
    displayName: 'Kasia',
    greeting: 'Kochana Kasiu',
    gender: 'f',
    familyBanner: 'Wesołych Świąt, Rodzino Rzeźnicki!',
    exactNames: ['katarzyna', 'kasia'],
    aliases: ['kasienka', 'kaska'],
    confirmPrompt: 'Czy to Ty, Kochana Kasiu?',
    message:
      'Cześć Druga Mamo! Mam nadzieję, że ten drobiazg Ci się spodoba i chciałem życzyć Ci bardzo Wesołych Świąt. Wiem, że na pewno jesteś przeszczęśliwa w towarzystwie swojego szanownego męża i dzieciaków, oczywiście razem z Paco i Funią! Bardzo Was kocham i mocno ściskam!',
    theme: 'gold',
    treeText: 'WESOŁYCH ŚWIĄT',
  },
  {
    slug: 'robert',
    displayName: 'Robert',
    greeting: 'Kochany Robercie',
    gender: 'm',
    familyBanner: 'Wesołych Świąt, Rodzino Gorlicki!',
    exactNames: ['robert'],
    aliases: ['roberto', 'rob'],
    confirmPrompt: 'Czy to Ty, Kochany Robercie?',
    message:
      'Robercie, ogromnie dziękuję Ci za wszystko, za ciepło i tak serdeczne przyjęcie. Życzę Ci Wesołych Świąt! Wiem, że będziesz się cieszył wspaniałą rodziną u boku Agi, Juli i Kajetana. Z Ciebie to naprawdę szczęściarz (zresztą tak jak ze mnie, hahaha). Mocny uścisk! P.S. Powoli staję się wielkim fanem Szydłowca!',
    theme: 'classic',
    treeText: 'WESOŁYCH ŚWIĄT',
  },
  {
    slug: 'aga',
    displayName: 'Aga',
    greeting: 'Kochana Ago',
    gender: 'f',
    familyBanner: 'Wesołych Świąt, Rodzino Gorlicki!',
    exactNames: ['agnieszka', 'aga'],
    aliases: ['agusia', 'agus'],
    confirmPrompt: 'Czy to Ty, Kochana Ago?',
    message:
      'Niech Bóg błogosławi tę wspaniałą kobietę! Chcę Ci życzyć bardzo Wesołych Świąt i podkreślić, jak bardzo jestem wdzięczny za tak ciepłe przyjęcie w ostatnich tygodniach. Mam nadzieję, że świetnie spędzasz ten czas, choć słyszałem, że dopadło Cię lekkie przeziębienie, ale nic to, baw się dobrze mimo wszystko! Mocny uścisk, kochana teściowo (ups! 😊)',
    theme: 'gold',
    treeText: 'WESOŁYCH ŚWIĄT',
  },
  {
    slug: 'jula',
    displayName: 'Jula',
    greeting: 'Kochanie',
    gender: 'f',
    familyBanner: 'Wesołych Świąt, Rodzino Gorlicki!',
    exactNames: ['jula', 'julia'],
    aliases: ['julka', 'juleczka', 'kochanie'],
    confirmPrompt: 'Czy to Ty, moje Kochanie?',
    message:
      'Hej, moja śliczna dziewczyno. Twoja miłość i obecność to najpiękniejszy prezent, jaki mogłem dostać. Jesteś cudowna i niesamowita, chcę odkrywać w Tobie jeszcze więcej i jestem pewien, że spędzisz dziś magiczny wieczór z rodziną, którą już bardzo polubiłem. Kocham Cię!',
    theme: 'gold',
    treeText: 'WESOŁYCH ŚWIĄT',
  },
  {
    slug: 'bozenka',
    displayName: 'Bożenka',
    greeting: 'Kochana Babciu Bożenko',
    gender: 'f',
    familyBanner: 'Wesołych Świąt, Kochana Babciu!',
    exactNames: ['bozenka', 'bozena'],
    aliases: ['babcia', 'babcia bozenka', 'boz'],
    confirmPrompt: 'Czy to Ty, Kochana Babciu Bożenko?',
    message:
      'Kochana Babciu Bożenko, już nie mogę się doczekać, kiedy znów Cię odwiedzę, zagramy razem w karty i posiedzimy przy Waszym stole! Przekaż wszystkim serdeczne pozdrowienia i życzę Ci cudownych, spokojnych Świąt!',
    theme: 'sakura',
    treeText: 'WESOŁYCH ŚWIĄT',
  },
];

const POLISH_DIACRITICS: Record<string, string> = {
  ą: 'a',
  ć: 'c',
  ę: 'e',
  ł: 'l',
  ń: 'n',
  ó: 'o',
  ś: 's',
  ź: 'z',
  ż: 'z',
};

export function normalizePolishInput(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[ąćęłńóśźż]/g, (ch) => POLISH_DIACRITICS[ch] ?? ch)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) dp[j] = j;

  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
      }
      prev = temp;
    }
  }
  return dp[n];
}

export interface NameMatchResult {
  type: 'exact' | 'confirm' | 'none';
  candidates: PolishPerson[];
}

/**
 * Matches user input against the Polish family pool:
 * - Exact canonical name (`exactNames`) -> skips confirmation (`type: 'exact'`).
 * - Alias (like `Miko`, `Mikson`, `Zuza`) or fuzzy/prefix match -> shows confirmation (`type: 'confirm'`).
 */
export function matchPolishPerson(rawInput: string): NameMatchResult {
  const norm = normalizePolishInput(rawInput);
  if (!norm) {
    return { type: 'none', candidates: [] };
  }

  // Strip optional "babcia " or trailing surname so "Robert Gorlicki" or "Babcia Bożenka" matches cleanly!
  const withoutHonorific = norm.replace(/^(babcia|pani|pan|wujek|ciocia)\s+/, '');
  const firstWord = withoutHonorific.split(' ')[0];

  // 1. Exact canonical match -> no confirmation needed
  const exact = POLISH_FAMILY.find(
    (p) =>
      p.exactNames.includes(norm) ||
      p.exactNames.includes(withoutHonorific) ||
      (firstWord.length >= 3 && p.exactNames.includes(firstWord)),
  );
  if (exact) {
    return { type: 'exact', candidates: [exact] };
  }

  // 2. Alias match (e.g. Miko / Mikołaj / Mikson / Zuza / Julka) -> festive confirmation gift-tag
  const aliasMatches = POLISH_FAMILY.filter(
    (p) =>
      p.aliases.includes(norm) ||
      p.aliases.includes(withoutHonorific) ||
      (firstWord.length >= 3 && p.aliases.includes(firstWord)),
  );
  if (aliasMatches.length > 0) {
    return { type: 'confirm', candidates: aliasMatches };
  }

  // 3. Prefix (>= 3 chars) or fuzzy match (typos up to distance 2)
  const scored: { person: PolishPerson; score: number }[] = [];
  for (const person of POLISH_FAMILY) {
    const tokens = [...person.exactNames, ...person.aliases];
    let best = 99;
    for (const tok of tokens) {
      if (firstWord.length >= 3 && tok.startsWith(firstWord)) {
        best = Math.min(best, 0.5);
      } else {
        const dist = levenshtein(firstWord, tok);
        const maxAllowed = tok.length <= 4 ? 1 : 2;
        if (dist <= maxAllowed) {
          best = Math.min(best, dist);
        }
      }
    }
    if (best < 99) {
      scored.push({ person, score: best });
    }
  }

  scored.sort((a, b) => a.score - b.score);
  if (scored.length > 0) {
    return {
      type: 'confirm',
      candidates: scored.slice(0, 3).map((s) => s.person),
    };
  }

  return { type: 'none', candidates: [] };
}

export function findPolishPersonBySlug(slug: string): PolishPerson | undefined {
  const clean = normalizePolishInput(slug);
  return POLISH_FAMILY.find((p) => p.slug === clean);
}

export function toRecipientConfig(person: PolishPerson): RecipientConfig {
  return {
    name: person.displayName,
    message: person.message,
    theme: person.theme,
    treeText: person.treeText,
    music: true,
    musicStyle: person.musicStyle ?? 'chime',
    lang: 'pl',
    greetingLabel: person.greeting,
    familyBanner: person.familyBanner,
  };
}
