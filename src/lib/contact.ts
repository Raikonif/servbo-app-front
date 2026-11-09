// The counterpart's WhatsApp, serialized only once an offer or inquiry is
// accepted (openspec marketplace-sections D4). Never in public payloads.
export type Contact = {
  name: string;
  whatsapp: string;
  wa_link: string | null; // null without a usable number
};

// Same rule as the API: 8–15 digits, optional leading "+", spaces and dashes
// ignored. The API adds Bolivia's 591 to 8-digit numbers.
export const isWhatsapp = (value: string) =>
  /^\+?\d{8,15}$/.test(value.replace(/[\s-]/g, ""));

// Suggestions for city fields and the city filters (free text is allowed:
// the API matches the city case-insensitively).
export const CITIES = [
  "La Paz",
  "El Alto",
  "Santa Cruz",
  "Cochabamba",
  "Sucre",
  "Oruro",
  "Potosí",
  "Tarija",
  "Trinidad",
  "Cobija",
] as const;
