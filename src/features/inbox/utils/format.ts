const AVATAR_TONES = [
  "bg-sky-600 text-white",
  "bg-blue-600 text-white",
  "bg-indigo-600 text-white",
  "bg-cyan-700 text-white",
  "bg-teal-600 text-white",
  "bg-violet-600 text-white",
  "bg-slate-600 text-white",
] as const;

function lettersOnly(value: string): string {
  return Array.from(value)
    .filter((char) => /\p{L}/u.test(char))
    .join("");
}

export function contactInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .map(lettersOnly)
    .filter(Boolean);

  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }

  if (words[0]) {
    return words[0].slice(0, 2).toUpperCase();
  }

  const digits = name.replace(/\D/g, "").slice(-2);
  return digits || "·";
}

export function contactAvatarTone(seed: string): string {
  const key = seed.trim() || "contacto";
  let hash = 0;
  for (const char of key) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

export function formatListTime(ts: number): string {
  const date = new Date(ts);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfYesterday = new Date(startOfToday.getTime() - 86_400_000);

  if (date >= startOfToday) {
    return date.toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" });
  }
  if (date >= startOfYesterday) return "Ayer";
  return date.toLocaleDateString("es-CO", { day: "2-digit", month: "short" });
}

export function formatPhoneDisplay(contactId: string): string {
  return contactId.replace(/^whatsapp:/, "").replace(/^\+/, "+");
}
