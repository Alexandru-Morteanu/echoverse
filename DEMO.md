# SoundBridge — script de demo pentru juriu (~5 min)

Bazat pe PLAN.md §2.5 (storyline) și §13 (definition of done). Toate rutele de mai jos există în `src/app`.

Conturi demo (butoane pe `/login`, secțiunea „sau intră direct în demo”):

| Buton | Cont | Entitate |
|---|---|---|
| „Intră ca organizator” | `organizer@demo.soundbridge.ro` | Primăria Orașului Valea Argintie |
| „Intră ca artist” | `artist@demo.soundbridge.ro` | Mara Ilie (protagonistă, fictivă) |
| „Intră ca casă de discuri” | `label@demo.soundbridge.ro` | Nord Records (fictivă) |

Sfat: deschide 3 ferestre incognito/profiluri diferite, câte una logată pe fiecare rol, ca să nu pierzi timp cu logout/login.

---

## Checklist înainte de demo (cu 30 min înainte)

- [ ] URL-ul de deploy se deschide; `/login` arată cele 3 butoane demo.
- [ ] `.env` pe Vercel: `AI_CACHE_MODE=cache_only` dacă Wi-Fi-ul e nesigur (altfel `prefer_live`).
- [ ] Cache AI încălzit: `curl -X POST -H "x-warm-token: $WARM_TOKEN" https://<host>/api/ai/warm` → răspuns JSON fără erori.
- [ ] Reset demo (`npm run seed -- --reset-demo`), ca inbox-ul Marei să nu conțină deja oferta de 1.200 € din repetiții. Simplul `npm run seed` nu șterge ce s-a creat la repetiții.
- [ ] Rulat o dată tot flow-ul cap-coadă (organizator → artist → label → radar).
- [ ] Ales dinainte profilul radar de arătat (`/artists/<slug>`) și verificat că harta + linkurile sursă merg.
- [ ] Un cont nou de artist pregătit (sau creat live pe `/register`) pentru „Revendică profilul”.
- [ ] Zoom browser ~110–125%, notificări oprite, tab-uri inutile închise.
- [ ] Backup local pornit pe laptop (`npm run dev`, vezi „Plan B”).

---

## Script pas cu pas

### 0. Intro (0:00–0:20)
- Ecran: landing `/`.
- Spune: „Organizatorii din orașele mici nu știu pe cine să invite și cât să plătească. Artiștii emergenți nu știu cât valorează. SoundBridge leagă cele două părți cu date reale și AI.”

### 1. Organizator — Booking Match (0:20–1:10)
- Click „Intră ca organizator” → `/organizer` → „Evenimentele mele” (`/organizer/events`) → evenimentul demo (Zilele orașului, august, public de familie) → `/organizer/events/[id]`.
- Scroll la secțiunea „Booking Match”: 5 artiști (mix radar + demo) cu scor, motive (Buget, Experiență, Regiune, Disponibil), aparițiile pe hartă și „Onorariu estimat” marcat „estimare”.
- Spune: „Primăria vede imediat 5 artiști potriviți, de ce se potrivesc și un interval de onorariu estimat. Artiștii radar sunt reali, cu apariții verificate din surse publice.”

### 2. „Cere ofertă” 1.200 € (1:10–1:50)
- Click „Cere ofertă” pe cardul Marei Ilie → dialogul „Cere ofertă: Mara Ilie”.
- În „Onorariu oferit (EUR)” scrie **1200** → AI-ul generează cererea în română → editează un cuvânt (arată că e editabilă) → „Trimite cererea (1.200 €)”.
- Spune: „AI-ul scrie cererea, omul o verifică și o trimite. Oferim intenționat sub piață: 1.200 €.”

### 3. Artist — negociere în inbox (1:50–3:00)
- Fereastra artistului: „Intră ca artist” → „Inbox” (`/inbox`) → thread-ul nou de la Primărie → `/inbox/[threadId]`.
- Panoul de negociere: verdict **„Sub piață”**, bara „Interval estimat pentru nivelul tău” (tier 2, zilele orașului: 1.500–5.000 €), evenimente comparabile, explicație („Calcul automat din datele platformei”).
- „Răspunde cu agentul AI” → „Contraofertă” → „Suma contraofertei (€)” e precompletată cu **3.300 €** → apare ciorna „în vocea ta” (tonul și semnătura Marei, configurate în „Vocea mea (AI)”, `/artist/voice`).
- Editează ușor ciorna → „Trimite”.
- Spune: „Mara află că oferta e sub piață și de ce. AI-ul răspunde în stilul ei, dar nu trimite nimic singur: mesajul pleacă doar când apasă «Trimite».”

### 4. Artist — Growth Score, raport, venituri, calendar (3:00–3:40)
- „Panou” (`/artist`): grafice ascultători + Growth Score.
- „Raport AI” (`/artist/report`): secțiunile raportului cu marcajul „Generat cu AI”.
- „Estimator venituri” (`/artist/earnings`): „Venit anual estimat”, „Pe tip de eveniment” (Minim/Maxim), streaming × 12 luni.
- „Calendar” (`/artist/calendar`): aparițiile trecute și viitoare; (opțional) „Case de discuri” (`/artist/labels`) cu potrivirile de label.
- Spune: „Artistul își vede creșterea, primește un raport și își poate planifica venitul anual — totul marcat ca estimare.”

### 5. Label — descoperire și comparație (3:40–4:20)
- Fereastra label: „Intră ca casă de discuri” → „Descoperă artiști” (`/label/discover`): Mara apare cu scor de potrivire. (Filtrele avansate sunt pe „Evenimente” la artist, nu aici.)
- Selectează 2–3 artiști → comparație (`/label/compare`).
- Menționează: Global Records apare ca profil real de label (`/labels/[slug]`), doar informații neutre + roster.
- Spune: „Nord Records găsește talente emergente după date, nu după noroc, și le compară unul lângă altul.”

### 6. Radar — profil real + revendicare (4:20–4:50)
- Deschide `/artists/<slug>` (profilul radar ales dinainte): apariții reale pe hartă cu linkuri sursă; „Statistici indisponibile” în loc de scor.
- Arată butonul „Revendică profilul” (cu contul nou de artist, dacă e timp).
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
| Oferta de 1.200 € există deja în inbox | Folosește thread-ul existent sau rulează `npm run seed -- --reset-demo` înainte de demo. |
| Un pas pică live | Sari la pasul următor; fiecare rol e deja logat în fereastra lui. |
