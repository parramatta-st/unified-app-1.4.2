export type PronounSet = "they" | "she" | "he" | "other";
export interface TokenCtx {
  name: string;
  topic?: string;
  tutor?: string;
  centre?: string;
  pronouns?: string; // e.g., "she/her", "he/him", "they/them"
}

/** Normalize a pronoun string (from CSV) into a set label. */
export function inferPronouns(p?: string): PronounSet {
  const s = (p || "").toLowerCase();
  if (s.includes("they")) return "they";
  if (s.includes("she")) return "she";
  if (s.includes("he")) return "he";
  return "they"; // default neutral
}

function cap(w: string) { return w.charAt(0).toUpperCase() + w.slice(1); }

function buildMap(set: PronounSet) {
  if (set === "she") {
    return {
      they: "she", them: "her", their: "her", theirs: "hers", themself: "herself",
      is_are: "is", has_have: "has", does_do: "does"
    };
  }
  if (set === "he") {
    return {
      they: "he", them: "him", their: "his", theirs: "his", themself: "himself",
      is_are: "is", has_have: "has", does_do: "does"
    };
  }
  // they (default, neutral singular)
  return {
    they: "they", them: "them", their: "their", theirs: "theirs", themself: "themself",
    is_are: "are", has_have: "have", does_do: "do"
  };
}

/** Replace tokens with correct pronouns and context values. */
export function renderTokens(tmpl: string, ctx: TokenCtx): string {
  const set = buildMap(inferPronouns(ctx.pronouns));
  const base: Record<string,string> = {
    name: ctx.name || "",
    topic: ctx.topic || "",
    tutor: ctx.tutor || "",
    centre: ctx.centre || "",
    ...set
  };

  // also provide Capitalized variants
  const capitalized: Record<string,string> = {};
  for (const [k,v] of Object.entries(base)) capitalized[cap(k)] = cap(v);

  const all = { ...base, ...capitalized };
  return tmpl.replace(/\{([A-Za-z_]+)\}/g, (_, key) => {
    return all[key] ?? `{${key}}`;
  });
}
