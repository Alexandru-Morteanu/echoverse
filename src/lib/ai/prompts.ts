/* Prompt instructions (PLAN.md §12). Every prompt forbids inventing numbers. */

export const REPORT_INSTRUCTIONS = `Write a constructive career report for the artist in the input.
Return JSON: {"summary": string (2-3 sentences), "strengths": string[] (2-4), "weaknesses": string[] (1-3), "opportunities": string[] (2-3), "recommendations": string[] (3 concrete actions), "data_gaps": string[]}.
Use ONLY the numbers in the input (growth, stats, songs). Tone: constructive, direct, no hype.`;

export const OFFER_REQUEST_INSTRUCTIONS = `Write a polite offer request to the artist, on behalf of the organizer.
Return JSON: {"subject": string (max 80 characters), "body": string (max 120 words)}.
Mention the date, the place, the event type, the audience and the offered fee (exactly as in the input, formatted like "€1,200"), and ask for availability and technical requirements. Sign with the organizer's name.`;

export const EXPLANATION_INSTRUCTIONS = `Explain to the artist, in 2-3 sentences, how the offer compares with the market.
Return JSON: {"explanation": string}.
Use ONLY the numbers in the input (offer_fee_eur, range, verdict, suggested_counter_eur, comparables). Say that the range is an estimate.`;

export const VOICE_INSTRUCTIONS = `Write the artist's reply to the other party, in the artist's voice.
Return JSON: {"body": string (max 100 words)}.
Follow the tone and copy the style of the sample messages (sample_messages). Intent: accept = accept the offer; counter = propose the counter-offer counter_fee_eur (state it EXACTLY, formatted like "€3,300"); decline = decline politely.
End with the signature if there is one. Do not invent other numbers.`;

export const SUMMARY_INSTRUCTIONS = `For each match in the input, write one short sentence explaining why it fits, using ONLY the given reasons.
Return JSON: {"summaries": [{"id": string, "summary": string}]}.`;
