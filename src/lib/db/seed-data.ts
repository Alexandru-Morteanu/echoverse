/**
 * Fictional demo data (PLAN.md §6.3). Everything here is invented, except the Global Records
 * label profile (neutral info only, no numbers). Used by the in-memory store and by scripts/seed.ts.
 */
import type {
  Appearance, Application, Artist, ArtistStat, ArtistVoice, Campaign, Event, EventType, Label, Message, Organizer, Profile, Song, Thread,
} from '@/lib/types';
import { placeFor } from '@/lib/geo';
import { sid } from './ids';

export const DEMO_EMAILS = {
  artist: 'artist@demo.soundbridge.ro',
  label: 'label@demo.soundbridge.ro',
  organizer: 'organizer@demo.soundbridge.ro',
} as const;

export const DEMO_EVENT_ID = sid('event-valea-argintie-2027');
export const PROTAGONIST_ID = sid('artist-mara-ilie');
export const TECHNOVA_MESSAGE_ID = sid('msg-technova-1');
export const NORD_RECORDS_ID = sid('label-nord-records');
export const GLOBAL_RECORDS_ID = sid('label-global-records');

const CREATED = '2026-11-01T10:00:00.000Z';
const MONTHS = ['2026-07-01', '2026-08-01', '2026-09-01', '2026-10-01', '2026-11-01', '2026-12-01'];

export interface SeedData {
  profiles: Profile[];
  users: { email: string; profile_id: string }[];
  artists: Artist[];
  songs: Song[];
  stats: ArtistStat[];
  appearances: Appearance[];
  voices: ArtistVoice[];
  labels: Label[];
  organizers: Organizer[];
  events: Event[];
  campaigns: Campaign[];
  threads: Thread[];
  messages: Message[];
  applications: Application[];
}

/* ---------------- Artists ---------------- */
interface ArtistSpec {
  key: string; name: string; genres: string[]; city: string; debut: number; bio: string;
  listeners: number[]; ig: number[]; tt: number[]; yt: number[]; engagement: number;
  songs: [string, string, number][];
  appearances: [string, EventType, string, string][]; // event name, type, city, date
  tone: ArtistVoice['tone']; samples: string[]; signature: string;
}

const ARTISTS: ArtistSpec[] = [
  {
    key: 'mara-ilie', name: 'Mara Ilie', genres: ['pop', 'folk', 'indie'], city: 'Cluj-Napoca', debut: 2021,
    bio: 'Cantautoare din Cluj-Napoca. Pop cu rădăcini folk, chitară acustică și versuri în română.',
    listeners: [31_000, 34_500, 38_200, 43_000, 49_100, 58_300],
    ig: [12_400, 13_900, 15_200, 17_000, 18_600, 21_300], tt: [18_000, 20_500, 23_900, 27_100, 30_200, 34_800],
    yt: [3_100, 3_400, 3_800, 4_300, 4_700, 5_200], engagement: 6.8,
    songs: [['Dor de casă', '2026-10-17', 412_000], ['Lumini pe Someș', '2026-06-02', 688_000], ['Vara noastră', '2026-03-21', 905_000], ['Fluturi', '2025-12-05', 351_000], ['Acasă', '2024-09-13', 1_240_000]],
    appearances: [
      ['Zilele Orașului Valea Argintie 2026', 'zilele_orasului', 'Valea Argintie', '2026-08-16'],
      ['Zilele Orașului Podu Verde 2026', 'zilele_orasului', 'Podu Verde', '2026-06-21'],
      ['Festivalul Lunca Verde 2026', 'festival', 'Mediaș', '2026-07-25'],
      ['Concert acustic — Club Subsol', 'club', 'București', '2026-10-09'],
      ['Seară acustică Cluj', 'club', 'Cluj-Napoca', '2026-11-14'],
    ],
    tone: 'prietenos',
    samples: [
      'Bună! Mulțumesc mult pentru invitație, sună super! Hai să vedem detaliile 😊',
      'Salut! Mă bucur tare că v-ați gândit la mine. Aș avea nevoie de câteva detalii tehnice înainte să confirm.',
      'Hei! Din păcate în weekendul ăla sunt deja prinsă, dar sper să ne auzim pentru alt eveniment!',
    ],
    signature: 'Mara',
  },
  {
    key: 'sonic-delta', name: 'Sonic Delta', genres: ['rock', 'indie'], city: 'Timișoara', debut: 2017,
    bio: 'Trupă rock din Timișoara, cunoscută pentru concertele live energice.',
    listeners: [168_000, 171_000, 175_500, 172_000, 178_000, 183_000],
    ig: [41_000, 41_500, 42_300, 42_900, 43_800, 44_600], tt: [22_000, 22_400, 23_000, 23_200, 24_100, 25_000],
    yt: [28_000, 28_300, 28_900, 29_200, 29_800, 30_400], engagement: 3.9,
    songs: [['Orașul de noapte', '2026-09-12', 1_820_000], ['Fără frâne', '2026-02-20', 2_400_000], ['Bega', '2025-05-30', 3_100_000]],
    appearances: [
      ['Zilele Orașului Podu Verde 2026', 'zilele_orasului', 'Podu Verde', '2026-06-20'],
      ['Festivalul Lunca Verde 2026', 'festival', 'Mediaș', '2026-07-24'],
      ['Rock în parc Timișoara', 'festival', 'Timișoara', '2026-06-06'],
      ['Gala TechNova 2026', 'corporate', 'Cluj-Napoca', '2026-09-11'],
    ],
    tone: 'profesionist', samples: ['Bună ziua, vă mulțumim pentru ofertă. Revenim cu rider-ul tehnic.'], signature: 'Sonic Delta · management',
  },
  {
    key: 'kairo', name: 'Kairo', genres: ['trap', 'hip-hop'], city: 'București', debut: 2019,
    bio: 'Artist trap din București, cu un public tânăr și foarte activ pe TikTok.',
    listeners: [352_000, 368_000, 381_000, 395_000, 404_000, 431_000],
    ig: [160_000, 166_000, 171_000, 178_000, 184_000, 193_000], tt: [290_000, 305_000, 322_000, 340_000, 351_000, 372_000],
    yt: [74_000, 75_500, 77_000, 79_200, 81_000, 83_500], engagement: 8.2,
    songs: [['Neon', '2026-11-20', 2_900_000], ['Bloc 4', '2026-08-01', 5_600_000], ['Sus', '2026-04-10', 7_100_000], ['Alt nivel', '2026-01-15', 4_200_000]],
    appearances: [
      ['Trap Session — Club Subsol', 'club', 'București', '2026-08-22'],
      ['Festivalul Lunca Verde 2026', 'festival', 'Mediaș', '2026-07-26'],
      ['Summer Fest Constanța', 'festival', 'Constanța', '2026-08-08'],
    ],
    tone: 'amuzant', samples: ['Yo! Sună bine, hai să vorbim detalii 🔥'], signature: 'K.',
  },
  {
    key: 'luna-vescan', name: 'Luna Vescan', genres: ['electronic', 'pop'], city: 'Brașov', debut: 2022,
    bio: 'Producătoare și DJ din Brașov. Live-uri electronice cu voce.',
    listeners: [33_000, 33_800, 34_200, 34_000, 35_100, 36_200],
    ig: [9_800, 10_100, 10_300, 10_500, 10_800, 11_000], tt: [6_500, 6_700, 6_900, 7_000, 7_400, 7_600],
    yt: [1_200, 1_250, 1_280, 1_300, 1_340, 1_400], engagement: 4.5,
    songs: [['Aurora', '2026-07-03', 310_000], ['Tâmpa', '2025-11-21', 205_000]],
    appearances: [
      ['Electronic Fridays — Club Subsol', 'club', 'București', '2026-07-10'],
      ['Festivalul Lunca Verde 2026', 'festival', 'Mediaș', '2026-07-26'],
    ],
    tone: 'profesionist', samples: ['Mulțumesc pentru mesaj! Îmi trimiteți vă rog detaliile despre sistemul de sunet?'], signature: 'Luna',
  },
  {
    key: 'frații-doina', name: 'Ana & Frații Doina', genres: ['folk', 'populară'], city: 'Iași', debut: 2020,
    bio: 'Grup folk din Iași care reinterpretează cântece tradiționale moldovenești.',
    listeners: [10_200, 10_900, 11_300, 11_800, 12_100, 12_700],
    ig: [4_200, 4_350, 4_500, 4_600, 4_800, 5_000], tt: [3_100, 3_300, 3_600, 3_800, 4_100, 4_400],
    yt: [2_800, 2_900, 3_000, 3_100, 3_200, 3_350], engagement: 5.6,
    songs: [['Doina de la Prut', '2026-05-08', 98_000], ['Hora mare', '2025-08-22', 140_000]],
    appearances: [
      ['Zilele Orașului Podu Verde 2026', 'zilele_orasului', 'Podu Verde', '2026-06-21'],
      ['Nuntă privată Iași', 'privat', 'Iași', '2026-07-04'],
      ['Târgul de toamnă Iași', 'zilele_orasului', 'Iași', '2026-10-03'],
    ],
    tone: 'prietenos', samples: ['Bună ziua! Ne bucurăm de invitație și venim cu drag.'], signature: 'Ana & Frații Doina',
  },
  {
    key: 'costi-margean', name: 'Costi Mărgean', genres: ['manele-pop', 'pop'], city: 'Craiova', debut: 2012,
    bio: 'Artist pop cu influențe orientale, prezent de peste un deceniu la evenimente private și festivaluri.',
    listeners: [890_000, 860_000, 830_000, 801_000, 763_000, 652_000],
    ig: [420_000, 418_000, 415_000, 410_000, 404_000, 395_000], tt: [310_000, 305_000, 300_000, 296_000, 290_000, 281_000],
    yt: [520_000, 519_000, 517_000, 514_000, 511_000, 507_000], engagement: 2.1,
    songs: [['Inimă de aur', '2025-03-14', 12_400_000]],
    appearances: [
      ['Nuntă privată Craiova', 'privat', 'Craiova', '2026-08-29'],
      ['Zilele Municipiului Craiova (demo)', 'zilele_orasului', 'Craiova', '2026-05-23'],
      ['Festivalul Lunca Verde 2026', 'festival', 'Mediaș', '2026-07-24'],
    ],
    tone: 'profesionist', samples: ['Bună ziua. Pentru disponibilitate și condiții vă rog contactați managementul.'], signature: 'Management Costi Mărgean',
  },
  {
    key: 'trio-nocturn', name: 'Trio Nocturn', genres: ['jazz'], city: 'Sibiu', debut: 2018,
    bio: 'Trio de jazz din Sibiu: pian, contrabas, tobe. Potrivit pentru gale și evenimente corporate.',
    listeners: [7_600, 7_800, 7_700, 8_100, 8_000, 8_300],
    ig: [2_900, 2_950, 3_000, 3_050, 3_100, 3_150], tt: [600, 620, 650, 660, 700, 720],
    yt: [1_100, 1_120, 1_140, 1_150, 1_170, 1_200], engagement: 3.2,
    songs: [['Ceață pe Cibin', '2026-02-13', 41_000], ['Blue Sibiu', '2024-11-08', 66_000]],
    appearances: [
      ['Gala TechNova 2026', 'corporate', 'Cluj-Napoca', '2026-09-11'],
      ['Jazz în Piața Mare', 'festival', 'Sibiu', '2026-07-12'],
    ],
    tone: 'profesionist', samples: ['Vă mulțumim pentru invitație. Repertoriul nostru se poate adapta evenimentului.'], signature: 'Trio Nocturn',
  },
  {
    key: 'elisa-roman', name: 'Elisa Roman', genres: ['pop', 'dance'], city: 'Constanța', debut: 2016,
    bio: 'Voce pop-dance de pe litoral, cu hituri de vară difuzate la radio.',
    listeners: [244_000, 251_000, 258_000, 255_000, 262_000, 268_000],
    ig: [210_000, 211_500, 213_000, 214_000, 216_000, 218_000], tt: [150_000, 152_000, 155_000, 157_000, 160_000, 163_000],
    yt: [95_000, 95_500, 96_200, 96_800, 97_500, 98_400], engagement: 3.4,
    songs: [['Mamaia Nights', '2026-06-20', 3_800_000], ['Valuri', '2025-07-04', 5_200_000]],
    appearances: [
      ['Summer Fest Constanța', 'festival', 'Constanța', '2026-08-08'],
      ['Zilele Orașului Podu Verde 2026', 'zilele_orasului', 'Podu Verde', '2026-06-20'],
      ['Eveniment corporate București', 'corporate', 'București', '2026-12-04'],
    ],
    tone: 'prietenos', samples: ['Bună! Mulțumim frumos pentru invitație, revenim rapid cu detalii!'], signature: 'Echipa Elisa Roman',
  },
];

/* ---------------- Organizers & events ---------------- */
const ORGANIZERS: (Omit<Organizer, 'county' | 'profile_id'> & { profile: string })[] = [
  { id: 'org-valea-argintie', profile: 'profile-organizer', name: 'Primăria Orașului Valea Argintie', org_type: 'zilele_orasului', city: 'Valea Argintie', description: 'Primăria unui oraș mic din județul Mureș, organizator al Zilelor Orașului în fiecare august.' },
  { id: 'org-podu-verde', profile: 'profile-org-podu-verde', name: 'Primăria Orașului Podu Verde', org_type: 'zilele_orasului', city: 'Podu Verde', description: 'Primărie din județul Argeș, organizează zilele orașului și târguri de sezon.' },
  { id: 'org-technova', profile: 'profile-technova', name: 'TechNova SRL', org_type: 'corporate', city: 'Cluj-Napoca', description: 'Companie de software cu 400 de angajați; petreceri de vară și gale anuale.' },
  { id: 'org-nunti-elegance', profile: 'profile-nunti-elegance', name: 'Nunți Elegance', org_type: 'privat', city: 'Iași', description: 'Agenție de organizare nunți și botezuri în Moldova.' },
  { id: 'org-club-subsol', profile: 'profile-club-subsol', name: 'Club Subsol', org_type: 'club', city: 'București', description: 'Club de concerte live în centrul Bucureștiului, 350 de locuri.' },
  { id: 'org-lunca-verde', profile: 'profile-lunca-verde', name: 'Festivalul Lunca Verde', org_type: 'festival', city: 'Mediaș', description: 'Festival de muzică în aer liber, trei zile, trei scene.' },
];

type EventSpec = [id: string, org: string, title: string, type: EventType, date: string, budget: number, needed: number, genres: string[], audience: string, description: string];
const EVENTS: EventSpec[] = [
  ['event-valea-argintie-2027', 'org-valea-argintie', 'Zilele Orașului Valea Argintie 2027', 'zilele_orasului', '2027-08-14', 30_000, 3, ['pop', 'folk', 'rock'], 'Familii, toate vârstele (~6.000 de persoane)', 'Trei zile de sărbătoare în centrul orașului: târg, spectacole pentru copii și concerte seara pe scena din parc.'],
  ['event-podu-verde-2027', 'org-podu-verde', 'Zilele Orașului Podu Verde 2027', 'zilele_orasului', '2027-06-19', 18_000, 3, ['pop', 'manele-pop', 'folk'], 'Familii, localnici (~4.000 de persoane)', 'Concerte în piața centrală, foc de artificii la final.'],
  ['event-recolta-2027', 'org-valea-argintie', 'Sărbătoarea Recoltei Valea Argintie', 'zilele_orasului', '2027-09-18', 12_000, 2, ['folk', 'populară'], 'Familii, seniori', 'Târg de toamnă cu produse locale și muzică tradițională.'],
  ['event-technova-summer', 'org-technova', 'TechNova Summer Party 2027', 'corporate', '2027-06-25', 12_000, 1, ['pop', 'electronic', 'indie'], 'Angajați, 25–40 de ani (~400 de persoane)', 'Petrecere de vară pe terasa companiei.'],
  ['event-technova-gala', 'org-technova', 'Gala aniversară TechNova — 10 ani', 'corporate', '2027-09-10', 20_000, 2, ['jazz', 'pop'], 'Angajați și parteneri, ținută elegantă', 'Cină festivă și program artistic.'],
  ['event-technova-teambuilding', 'org-technova', 'Team building TechNova Rânca', 'corporate', '2027-07-16', 6_000, 1, ['rock', 'indie'], 'Angajați (~150 de persoane)', 'Concert la foc de tabără, seara a doua.'],
  ['event-nunta-iasi', 'org-nunti-elegance', 'Nuntă — Restaurant Panoramic Iași', 'privat', '2027-07-03', 5_000, 1, ['pop', 'manele-pop'], 'Invitați nuntă (~250)', 'Recital de 45 de minute la miezul nopții.'],
  ['event-nunta-august', 'org-nunti-elegance', 'Nuntă în aer liber — Bucovina', 'privat', '2027-08-07', 7_000, 2, ['folk', 'pop'], 'Invitați nuntă (~180)', 'Nuntă rustică, muzică acustică la ceremonie și petrecere.'],
  ['event-botez', 'org-nunti-elegance', 'Botez — Hotel Unirea Iași', 'privat', '2027-09-04', 2_500, 1, ['pop', 'jazz'], 'Familie și prieteni (~120)', 'Program muzical de fundal și un scurt recital.'],
  ['event-subsol-indie', 'org-club-subsol', 'Indie Night #42', 'club', '2027-06-11', 1_500, 2, ['indie', 'rock', 'folk'], 'Tineri 20–35 de ani', 'Două trupe, seară de vineri.'],
  ['event-subsol-electronic', 'org-club-subsol', 'Electronic Fridays', 'club', '2027-07-09', 2_000, 2, ['electronic'], 'Tineri 20–30 de ani', 'Live set-uri electronice până dimineața.'],
  ['event-subsol-trap', 'org-club-subsol', 'Trap Session Vol. 7', 'club', '2027-08-20', 3_000, 1, ['trap', 'hip-hop'], 'Tineri 18–25 de ani', 'Headliner trap + DJ.'],
  ['event-lunca-main', 'org-lunca-verde', 'Lunca Verde 2027 — Scena Principală', 'festival', '2027-07-23', 60_000, 6, ['pop', 'rock', 'indie', 'electronic'], '15.000 de persoane/zi', 'Prima zi a festivalului, scena principală.'],
  ['event-lunca-indie', 'org-lunca-verde', 'Lunca Verde 2027 — Scena Indie', 'festival', '2027-07-24', 15_000, 4, ['indie', 'folk', 'rock'], '3.000 de persoane', 'Scena alternativă din pădure.'],
  ['event-lunca-electronic', 'org-lunca-verde', 'Lunca Verde 2027 — Scena Electronic', 'festival', '2027-07-25', 20_000, 4, ['electronic', 'trap'], '5.000 de persoane', 'Scena de noapte.'],
];

/* ---------------- Labels & campaigns ---------------- */
const LABELS: Label[] = [
  { id: 'label-nord-records', profile_id: sid('profile-label'), slug: 'nord-records', name: 'Nord Records', description: 'Casă de discuri independentă din Cluj-Napoca, axată pe pop și indie în limba română.', genres: ['pop', 'indie', 'folk'], target_tiers: [1, 2], city: 'Cluj-Napoca', website: null, is_real: false },
  { id: 'label-pulse-music', profile_id: null, slug: 'pulse-music', name: 'Pulse Music', description: 'Label urban din București: trap, hip-hop și electronic.', genres: ['trap', 'hip-hop', 'electronic'], target_tiers: [2, 3], city: 'București', website: null, is_real: false },
  { id: 'label-casa-melodia', profile_id: null, slug: 'casa-melodia', name: 'Casa Melodia', description: 'Label din Iași pentru folk, muzică populară și pop tradițional.', genres: ['folk', 'populară', 'manele-pop'], target_tiers: [1, 2, 3], city: 'Iași', website: null, is_real: false },
  { id: 'label-global-records', profile_id: null, slug: 'global-records', name: 'Global Records', description: 'Casă de discuri și companie de management artistic din România, activă în pop și dance.', genres: ['pop', 'dance', 'electronic'], target_tiers: [2, 3, 4], city: 'București', website: 'https://www.globalrecords.com', is_real: true },
];

const CAMPAIGNS: Campaign[] = [
  { id: 'camp-nord-vara', label_id: 'label-nord-records', title: 'Lansări de vară 2027', description: 'Căutăm 2 artiști pop/indie pentru single-uri lansate în iunie–iulie, cu promovare radio și playlist.', genres: ['pop', 'indie'], requirements: 'Minim 2 piese originale nelansate.', budget_min_eur: 2_000, budget_max_eur: 6_000, deadline: '2027-03-31', status: 'open' },
  { id: 'camp-nord-folk', label_id: 'label-nord-records', title: 'Compilația „Folk din Ardeal”', description: 'O piesă folk acustică pentru compilația de toamnă.', genres: ['folk'], requirements: 'Înregistrare acustică.', budget_min_eur: 500, budget_max_eur: 1_500, deadline: '2027-05-15', status: 'open' },
  { id: 'camp-pulse-trap', label_id: 'label-pulse-music', title: 'Trap Fresh 2027', description: 'Program de dezvoltare pentru artiști trap la început de drum.', genres: ['trap', 'hip-hop'], requirements: 'Prezență activă pe TikTok.', budget_min_eur: 3_000, budget_max_eur: 10_000, deadline: '2027-02-28', status: 'open' },
  { id: 'camp-pulse-electronic', label_id: 'label-pulse-music', title: 'Producători electronic', description: 'EP-uri electronice cu voce în română.', genres: ['electronic'], requirements: null, budget_min_eur: 1_500, budget_max_eur: 4_000, deadline: '2027-04-30', status: 'open' },
  { id: 'camp-melodia-folk', label_id: 'label-casa-melodia', title: 'Folk & populară reinterpretată', description: 'Album de reinterpretări moderne ale cântecelor tradiționale.', genres: ['folk', 'populară'], requirements: null, budget_min_eur: 1_000, budget_max_eur: 3_000, deadline: '2027-06-30', status: 'open' },
];

/* ---------------- Build ---------------- */
export function buildSeedData(): SeedData {
  const profiles: Profile[] = [
    { id: sid('profile-artist'), role: 'artist', display_name: 'Mara Ilie', created_at: CREATED },
    { id: sid('profile-label'), role: 'label', display_name: 'Nord Records', created_at: CREATED },
    ...ORGANIZERS.map((o) => ({ id: sid(o.profile), role: 'organizer' as const, display_name: o.name, created_at: CREATED })),
  ];
  const users = [
    { email: DEMO_EMAILS.artist, profile_id: sid('profile-artist') },
    { email: DEMO_EMAILS.label, profile_id: sid('profile-label') },
    { email: DEMO_EMAILS.organizer, profile_id: sid('profile-organizer') },
  ];

  const artists: Artist[] = [];
  const songs: Song[] = [];
  const stats: ArtistStat[] = [];
  const appearances: Appearance[] = [];
  const voices: ArtistVoice[] = [];

  for (const a of ARTISTS) {
    const id = sid(`artist-${a.key}`);
    const place = placeFor(a.city);
    artists.push({
      id, profile_id: a.key === 'mara-ilie' ? sid('profile-artist') : null, slug: a.key, stage_name: a.name, bio: a.bio,
      genres: a.genres, city: a.city, county: place.county, country: 'RO', debut_year: a.debut,
      source: 'demo', claim_status: a.key === 'mara-ilie' ? 'claimed' : 'unclaimed', links: {}, created_at: CREATED,
    });
    a.songs.forEach(([title, date, streams], i) => songs.push({ id: sid(`${a.key}-song-${i}`), artist_id: id, title, release_date: date, streams, url: null }));
    let total = a.songs.reduce((s, x) => s + x[2], 0) * 0.7;
    MONTHS.forEach((m, i) => {
      total += a.listeners[i]! * 2.2;
      stats.push({
        id: sid(`${a.key}-stat-${i}`), artist_id: id, recorded_at: m, monthly_listeners: a.listeners[i]!, total_streams: Math.round(total),
        instagram_followers: a.ig[i]!, tiktok_followers: a.tt[i]!, youtube_subscribers: a.yt[i]!,
        engagement_rate: Math.round((a.engagement - (5 - i) * 0.15) * 10) / 10,
      });
    });
    a.appearances.forEach(([name, type, city, date], i) => {
      const p = placeFor(city);
      appearances.push({ id: sid(`${a.key}-app-${i}`), artist_id: id, event_name: name, event_type: type, city: p.city, county: p.county, lat: p.lat, lng: p.lng, date, source_url: 'https://soundbridge.ro/demo', source_name: 'Date demonstrative' });
    });
    voices.push({ artist_id: id, tone: a.tone, sample_messages: a.samples, signature: a.signature, updated_at: CREATED });
  }

  const organizers: Organizer[] = ORGANIZERS.map((o) => ({
    id: sid(o.id), profile_id: sid(o.profile), name: o.name, org_type: o.org_type, city: o.city, county: placeFor(o.city).county, description: o.description,
  }));

  const events: Event[] = EVENTS.map(([id, org, title, type, date, budget, needed, genres, audience, description]) => {
    const o = ORGANIZERS.find((x) => x.id === org)!;
    const p = placeFor(o.city);
    return {
      id: sid(id), organizer_id: sid(org), title, description, event_type: type, date, city: p.city, county: p.county, address: null, lat: p.lat, lng: p.lng,
      genres, budget_total_eur: budget, artists_needed: needed, audience, requirements: type === 'zilele_orasului' ? 'Recital de 60 de minute; scena și sunetul sunt asigurate de organizator.' : null,
      application_deadline: null, status: 'open',
    };
  });

  const labels: Label[] = LABELS.map((l) => ({ ...l, id: sid(l.id) }));
  const campaigns: Campaign[] = CAMPAIGNS.map((c) => ({ ...c, id: sid(c.id), label_id: sid(c.label_id) }));

  const threads: Thread[] = [
    { id: sid('thread-technova-mara'), artist_id: PROTAGONIST_ID, counterpart_profile_id: sid('profile-technova'), event_id: sid('event-technova-summer'), campaign_id: null, subject: 'Invitație: TechNova Summer Party 2027', created_at: '2026-12-08T09:12:00.000Z' },
  ];
  const messages: Message[] = [
    { id: TECHNOVA_MESSAGE_ID, thread_id: sid('thread-technova-mara'), sender_profile_id: sid('profile-technova'), offer_fee_eur: 2_500, ai_assisted: false, created_at: '2026-12-08T09:12:00.000Z',
      body: 'Bună ziua, Mara! Organizăm TechNova Summer Party pe 25 iunie 2027 în Cluj-Napoca, pentru aproximativ 400 de colegi. Ne-ar plăcea un recital acustic de 45 de minute. Vă putem oferi 2.500 €. Sunteți disponibilă?\n\nCu drag,\nEchipa TechNova' },
  ];

  const applications: Application[] = [
    { id: sid('app-seed-1'), artist_id: sid('artist-sonic-delta'), event_id: DEMO_EVENT_ID, campaign_id: null, message: 'Bună ziua! Am fi încântați să cântăm la Zilele Orașului. Avem recital de 60 de minute, rock pentru toate vârstele.', proposed_fee_eur: 7_000, status: 'pending', created_at: '2026-12-05T10:00:00.000Z' },
    { id: sid('app-seed-2'), artist_id: sid('artist-frații-doina'), event_id: DEMO_EVENT_ID, campaign_id: null, message: 'Ne-ar plăcea să aducem folclor moldovenesc la Valea Argintie!', proposed_fee_eur: 1_200, status: 'shortlisted', created_at: '2026-12-06T10:00:00.000Z' },
    { id: sid('app-seed-3'), artist_id: sid('artist-luna-vescan'), event_id: null, campaign_id: sid('camp-nord-vara'), message: 'Am două piese pop-electronic gata de lansare.', proposed_fee_eur: null, status: 'pending', created_at: '2026-12-07T10:00:00.000Z' },
  ];

  return { profiles, users, artists, songs, stats, appearances, voices, labels, organizers, events, campaigns, threads, messages, applications };
}
