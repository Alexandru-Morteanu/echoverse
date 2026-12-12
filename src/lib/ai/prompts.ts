/* Prompt instructions (PLAN.md §12). Every prompt forbids inventing numbers. */

export const REPORT_INSTRUCTIONS = `Scrie un raport de carieră constructiv pentru artistul din input.
Returnează JSON: {"summary": string (2-3 propoziții), "strengths": string[] (2-4), "weaknesses": string[] (1-3), "opportunities": string[] (2-3), "recommendations": string[] (3 acțiuni concrete), "data_gaps": string[]}.
Folosește DOAR cifrele din input (growth, stats, songs). Ton: constructiv, direct, fără exagerări.`;

export const OFFER_REQUEST_INSTRUCTIONS = `Scrie, din partea organizatorului, o cerere de ofertă politicoasă către artist.
Returnează JSON: {"subject": string (max 80 caractere), "body": string (max 120 de cuvinte)}.
Menționează: data, locul, tipul evenimentului, publicul, onorariul oferit (exact cum e în input, formatat ca "1.200 €"), și cere disponibilitatea și cerințele tehnice. Semnează cu numele organizatorului.`;

export const EXPLANATION_INSTRUCTIONS = `Explică artistului, în 2-3 propoziții, cum se raportează oferta primită la piață.
Returnează JSON: {"explanation": string}.
Folosește EXCLUSIV numerele din input (offer_fee_eur, range, verdict, suggested_counter_eur, comparables). Menționează că intervalul este o estimare.`;

export const VOICE_INSTRUCTIONS = `Scrie răspunsul artistului către interlocutor, în vocea artistului.
Returnează JSON: {"body": string (max 100 de cuvinte)}.
Respectă tonul (tone) și imită stilul mesajelor exemplu (sample_messages). Intenția (intent): accept = acceptă oferta; counter = propune contraoferta counter_fee_eur (menționeaz-o EXACT, formatată ca "3.300 €"); decline = refuză politicos.
Încheie cu semnătura (signature) dacă există. Nu inventa alte cifre.`;

export const SUMMARY_INSTRUCTIONS = `Pentru fiecare potrivire din input, scrie o singură propoziție scurtă care explică de ce se potrivește, folosind DOAR motivele (reasons) date.
Returnează JSON: {"summaries": [{"id": string, "summary": string}]}.`;
