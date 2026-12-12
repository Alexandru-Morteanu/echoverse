# SoundBridge — script de demo pentru juriu (~5 min)

Bazat pe PLAN.md §2.5 (storyline) și §13 (definition of done). Toate rutele de mai jos există în `src/app`.

Conturi demo (butoane pe `/login`, secțiunea „or jump straight into the demo”):

| Buton | Cont | Entitate |
|---|---|---|
| „Sign in as organizer” | `organizer@demo.soundbridge.ro` | Primăria Orașului Valea Argintie |
| „Sign in as artist” | `artist@demo.soundbridge.ro` | Mara Ilie (protagonistă, fictivă) |
| „Sign in as label” | `label@demo.soundbridge.ro` | Nord Records (fictivă) |

Sfat: deschide 3 ferestre incognito/profiluri diferite, câte una logată pe fiecare rol, ca să nu pierzi timp cu logout/login.

---

## Checklist înainte de demo (cu 30 min înainte)

- [ ] URL-ul de deploy se deschide; `/login` arată cele 3 butoane demo.
- [ ] `.env` pe Vercel: `AI_CACHE_MODE=cache_only` dacă Wi-Fi-ul e nesigur (altfel `prefer_live`).
- [ ] Cache AI încălzit: `curl -X POST -H "x-warm-token: $WARM_TOKEN" https://<host>/api/ai/warm` → răspuns JSON fără erori.
- [ ] Reset demo (`npm run seed -- --reset-demo`), ca inbox-ul Marei să nu conțină deja oferta de €1,200 din repetiții. Simplul `npm run seed` nu șterge ce s-a creat la repetiții.
- [ ] Rulat o dată tot flow-ul cap-coadă (organizator → artist → label → radar).
- [ ] Ales dinainte profilul radar de arătat (`/artists/<slug>`) și verificat că harta + linkurile sursă merg.
- [ ] Un cont nou de artist pregătit (sau creat live pe `/register`) pentru „Claim profile”.
- [ ] Zoom browser ~110–125%, notificări oprite, tab-uri inutile închise.
- [ ] Backup local pornit pe laptop (`npm run dev`, vezi „Plan B”).

---

## Script pas cu pas

### 0. Intro (0:00–0:20)
- Ecran: landing `/`.
- Spune: „Organizatorii din orașele mici nu știu pe cine să invite și cât să plătească. Artiștii emergenți nu știu cât valorează. SoundBridge leagă cele două părți cu date reale și AI.”

### 1. Organizator — Booking Match (0:20–1:10)
- Click „Sign in as organizer” → `/organizer` → „My events” (`/organizer/events`) → evenimentul demo (Zilele orașului, august, public de familie) → `/organizer/events/[id]`.
- Scroll la secțiunea „Booking Match”: 5 artiști (mix radar + demo) cu scor, motive (Budget, Experience, Region, Available), aparițiile pe hartă și „Estimated fee” marcat „estimare”.
- Spune: „Primăria vede imediat 5 artiști potriviți, de ce se potrivesc și un interval de onorariu estimat. Artiștii radar sunt reali, cu apariții verificate din surse publice.”

### 2. „Request offer” €1,200 (1:10–1:50)
- Click „Request offer” pe cardul Marei Ilie → dialogul „Request offer: Mara Ilie”.
- În „Offered fee (EUR)” scrie **1200** → AI-ul generează cererea → editează un cuvânt (arată că e editabilă) → „Send request (€1,200)”.
- Spune: „AI-ul scrie cererea, omul o verifică și o trimite. Oferim intenționat sub piață: €1,200.”

### 3. Artist — negociere în inbox (1:50–3:00)
- Fereastra artistului: „Sign in as artist” → „Inbox” (`/inbox`) → thread-ul nou de la Primărie → `/inbox/[threadId]`.
- Panoul de negociere: verdict **„Below market”**, bara „Estimated range for your level” (tier 2, town days: €1,500–5,000), evenimente comparabile, explicație („Calcul automat din datele platformei”).
- „Reply with the AI agent” → „Counter” → „Counter-offer amount (€)” e precompletată cu **€3,300** → apare ciorna de răspuns, scurtă și profesionistă, semnată Mara Ilie.
- Editează ușor ciorna → „Send”.
- Spune: „Mara află că oferta e sub piață și de ce. AI-ul scrie ciorna, dar nu trimite nimic singur: mesajul pleacă doar când apasă «Send».” (Dacă alege „Accept”, oferta devine contract și apare pe dashboard la „Earnings”.)

### 4. Artist — dashboard și calendar (3:00–3:40)
- Meniul artistului are 5 intrări: Dashboard, Events, Calendar, Inbox, Profile.
- „Dashboard” (`/artist`): „Earnings” din contractele Marei (Earned €9,400, Confirmed €3,100, 6 contracte, grafic pe luni, lista Upcoming/Past), apoi Growth Score + „Your report” (rezumat și „What to do next”), apoi „Labels that fit you”.
- „Events” (`/artist/events`): tab-urile „Open events” și „My applications”.
- „Calendar” (`/artist/calendar`): aparițiile trecute și viitoare.
- Spune: „Artistul vede banii reali din contractele închise pe platformă, nu o estimare, plus cum crește și ce să facă mai departe.”

### 5. Label — descoperire și comparație (3:40–4:20)
- Fereastra label: „Sign in as label” → „Discover artists” (`/label/discover`): Mara apare cu scor de potrivire. (Filtrele avansate („Advanced filters”) sunt pe „Events” la artist, nu aici.)
- Selectează 2–3 artiști → comparație (`/label/compare`).
- Menționează: Global Records apare ca profil real de label (`/labels/[slug]`), doar informații neutre + roster.
- Spune: „Nord Records găsește talente emergente după date, nu după noroc, și le compară unul lângă altul.”

### 6. Radar — profil real + revendicare (4:20–4:50)
- Deschide `/artists/<slug>` (profilul radar ales dinainte): apariții reale pe hartă cu linkuri sursă; „No stats for this profile” în loc de scor.
- Arată butonul „Claim profile” (cu contul nou de artist, dacă e timp).
- Spune: „Pornim cu date reale: artiști români cu apariții verificate public. Fiecare își poate revendica profilul.”

### 7. Închidere (4:50–5:00)
- Spune: „SoundBridge: potrivire, preț corect și negociere asistată de AI — pentru organizatori, artiști și case de discuri.” (Opțional: calendarul organizatorului `/organizer/calendar`.)

---

## Plan B

| Problemă | Ce facem |
|---|---|
| OpenAI lent / căzut / Wi-Fi slab | Setează `AI_CACHE_MODE=cache_only` (Vercel env + redeploy, sau `.env.local` local). Cu cache-ul încălzit prin `POST /api/ai/warm` storyline-ul folosește rezultatele salvate; altfel intră fallback-urile deterministe (șabloane). |
| Deploy-ul nu merge | Local: `npm run dev` → `http://localhost:3000`, cu `.env.local` și `AI_CACHE_MODE=cache_only`; rulează `curl -X POST http://localhost:3000/api/ai/warm` (în dev nu cere token). |
| Harta se încarcă greu | Rămâi pe lista de evenimente / carduri; harta e doar un bonus. |
| Oferta de €1,200 există deja în inbox | Folosește thread-ul existent sau rulează `npm run seed -- --reset-demo` înainte de demo. |
| Un pas pică live | Sari la pasul următor; fiecare rol e deja logat în fereastra lui. |
