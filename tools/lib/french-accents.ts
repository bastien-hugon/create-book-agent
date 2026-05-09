/**
 * French missing-accent detector.
 *
 * Two lists:
 *  - HIGH_CONFIDENCE: stripped form is NOT a valid French word
 *    -> safe to auto-suggest the accented version.
 *  - AMBIGUOUS: stripped form could be valid; flag for manual review.
 *
 * The accented form preserves the original case ("Etre" -> "Etre" when input
 * was capitalized, "Être" when expected). We use a simple uppercase-first-letter
 * preserve rule.
 */

export interface AccentFinding {
  type: "missing_accent" | "ambiguous_accent";
  word: string;
  suggestion: string | null;
  alternatives?: string[];
  line: number;
  col: number;
  /** original line text (truncated) for context */
  context: string;
}

// Keys are in lowercase, ASCII-stripped form. Values are the accented version.
// Only words where the ASCII form is NOT a valid French word.
export const HIGH_CONFIDENCE_ACCENTS: Record<string, string> = {
  // copules / auxiliaires / formes verbales
  etre: "être",
  etes: "êtes",
  reve: "rêve",
  reves: "rêves",
  rever: "rêver",
  // adverbes / conjonctions
  tres: "très",
  deja: "déjà",
  apres: "après",
  pres: "près",
  meme: "même",
  memes: "mêmes",
  voila: "voilà",
  jusqu: "jusqu",
  // mots a accent grave classique
  regle: "règle",
  regles: "règles",
  siecle: "siècle",
  siecles: "siècles",
  pere: "père",
  peres: "pères",
  mere: "mère",
  meres: "mères",
  frere: "frère",
  freres: "frères",
  matiere: "matière",
  matieres: "matières",
  lumiere: "lumière",
  lumieres: "lumières",
  maniere: "manière",
  manieres: "manières",
  barriere: "barrière",
  barrieres: "barrières",
  carriere: "carrière",
  carrieres: "carrières",
  riviere: "rivière",
  rivieres: "rivières",
  premiere: "première",
  premieres: "premières",
  derniere: "dernière",
  dernieres: "dernières",
  modele: "modèle",
  modeles: "modèles",
  fidele: "fidèle",
  fideles: "fidèles",
  probleme: "problème",
  problemes: "problèmes",
  systeme: "système",
  systemes: "systèmes",
  theme: "thème",
  themes: "thèmes",
  // mots a accent aigu classique
  ecrire: "écrire",
  ecris: "écris",
  ecrit: "écrit",
  ecrits: "écrits",
  ecrite: "écrite",
  ecrites: "écrites",
  ecouter: "écouter",
  ecoute: "écoute",
  ecoutes: "écoutes",
  ecoutent: "écoutent",
  etude: "étude",
  etudes: "études",
  etudier: "étudier",
  etudie: "étudie",
  etudiant: "étudiant",
  etudiants: "étudiants",
  etat: "état",
  etats: "états",
  etape: "étape",
  etapes: "étapes",
  etoile: "étoile",
  etoiles: "étoiles",
  etranger: "étranger",
  etrangers: "étrangers",
  etrangere: "étrangère",
  etrangeres: "étrangères",
  ecole: "école",
  ecoles: "écoles",
  europeen: "européen",
  europeenne: "européenne",
  europeens: "européens",
  europeennes: "européennes",
  evenement: "événement",
  evenements: "événements",
  energie: "énergie",
  energies: "énergies",
  evident: "évident",
  evidente: "évidente",
  evidents: "évidents",
  evidentes: "évidentes",
  evidemment: "évidemment",
  experience: "expérience",
  experiences: "expériences",
  experimenter: "expérimenter",
  experimente: "expérimenté",
  esperer: "espérer",
  creer: "créer",
  creons: "créons",
  creent: "créent",
  creation: "création",
  creations: "créations",
  decider: "décider",
  decision: "décision",
  decisions: "décisions",
  decouvrir: "découvrir",
  decouverte: "découverte",
  decouvertes: "découvertes",
  decouvre: "découvre",
  determiner: "déterminer",
  determine: "déterminé",
  determination: "détermination",
  developper: "développer",
  developpe: "développé",
  developpement: "développement",
  developpements: "développements",
  reussir: "réussir",
  reussite: "réussite",
  reussi: "réussi",
  reussie: "réussie",
  realiser: "réaliser",
  realisation: "réalisation",
  realisations: "réalisations",
  realite: "réalité",
  realites: "réalités",
  liberte: "liberté",
  libertes: "libertés",
  verite: "vérité",
  verites: "vérités",
  qualite: "qualité",
  qualites: "qualités",
  quantite: "quantité",
  quantites: "quantités",
  activite: "activité",
  activites: "activités",
  identite: "identité",
  identites: "identités",
  mentalite: "mentalité",
  mentalites: "mentalités",
  societe: "société",
  societes: "sociétés",
  necessaire: "nécessaire",
  necessaires: "nécessaires",
  necessite: "nécessité",
  necessites: "nécessités",
  specifique: "spécifique",
  specifiques: "spécifiques",
  specialite: "spécialité",
  specialites: "spécialités",
  general: "général",
  generale: "générale",
  generaux: "généraux",
  generales: "générales",
  generation: "génération",
  generations: "générations",
  methode: "méthode",
  methodes: "méthodes",
  theorie: "théorie",
  theories: "théories",
  categorie: "catégorie",
  categories: "catégories",
  reference: "référence",
  references: "références",
  preference: "préférence",
  preferences: "préférences",
  consequence: "conséquence",
  consequences: "conséquences",
  frequence: "fréquence",
  frequences: "fréquences",
  frequent: "fréquent",
  frequente: "fréquente",
  frequents: "fréquents",
  frequentes: "fréquentes",
  regulier: "régulier",
  reguliere: "régulière",
  reguliers: "réguliers",
  regulieres: "régulières",
  ideal: "idéal",
  ideale: "idéale",
  ideaux: "idéaux",
  ideales: "idéales",
  // emotions / introspection
  serenite: "sérénité",
  anxiete: "anxiété",
  fierte: "fierté",
  // metiers / domaines (utiles pour notre niche infirmier liberal)
  infirmier: "infirmier",
  infirmiere: "infirmière",
  infirmieres: "infirmières",
  infirmiers: "infirmiers",
  liberal: "libéral",
  liberale: "libérale",
  liberaux: "libéraux",
  liberales: "libérales",
  hopital: "hôpital",
  hopitaux: "hôpitaux",
  pharmacie: "pharmacie", // no accent
  // money / finance
  fiscalite: "fiscalité",
  retraite: "retraite", // no accent
  cotisation: "cotisation", // no accent
  prelevement: "prélèvement",
  prelevements: "prélèvements",
  remunerer: "rémunérer",
  remunere: "rémunéré",
  remuneration: "rémunération",
  remunerations: "rémunérations",
  // misc fr
  caractere: "caractère",
  caracteres: "caractères",
  parametre: "paramètre",
  parametres: "paramètres",
  perimetre: "périmètre",
  perimetres: "périmètres",
  diametre: "diamètre",
  centimetre: "centimètre",
  metre: "mètre",
  metres: "mètres",
  kilometre: "kilomètre",
  kilometres: "kilomètres",
  arriere: "arrière",
  arrieres: "arrières",
  hierarchie: "hiérarchie",
  hierarchies: "hiérarchies",
  serie: "série",
  series: "séries",
  zero: "zéro",
  zeros: "zéros",
  numero: "numéro",
  numeros: "numéros",
  pierre: "pierre", // no accent (proper noun mostly)
};

// Removing duplicate keys (TS would error). Use a Set for clarity at runtime.
const HIGH_CONFIDENCE_KEYS = new Set(Object.keys(HIGH_CONFIDENCE_ACCENTS));

// Stripped form -> list of possible accented forms with hint.
export const AMBIGUOUS_ACCENTS: Record<string, string[]> = {
  a: ["a (verbe avoir)", "à (préposition)"],
  ou: ["ou (conjonction)", "où (lieu/temps)"],
  la: ["la (article/pronom)", "là (adverbe de lieu)"],
  des: ["des (article)", "dès (préposition de temps)"],
  ca: ["ça (pronom)", "çà (rare)"],
  sur: ["sur (préposition)", "sûr (adjectif)"],
  surs: ["surs (?)", "sûrs (adjectif pluriel)"],
  sure: ["sure (?)", "sûre (adjectif fém.)"],
  sures: ["sures (?)", "sûres (adjectif fém. pl.)"],
  du: ["du (article)", "dû (participe passé devoir)"],
  mur: ["mur (paroi)", "mûr (mature)"],
  murs: ["murs (parois)", "mûrs (matures)"],
  mure: ["mure (?)", "mûre (mature/fruit)"],
  tache: ["tache (sale)", "tâche (mission)"],
  taches: ["taches (sales)", "tâches (missions)"],
  cote: ["cote (rating)", "côte (rib/coast)", "côté (side)"],
  cotes: ["cotes (ratings)", "côtes", "côtés"],
  ete: ["été (saison)", "été (participe passé être)"],
  espere: ["espère (verbe)", "espéré (participe)"],
  decide: ["décide (verbe)", "décidé (participe)"],
  cree: ["crée (verbe)", "créé (participe)"],
  complete: ["complète (adjectif/verbe)", "complété (participe)"],
  eleve: ["élève (nom/verbe)", "élevé (participe)"],
  pecher: ["pêcher (poisson)", "pécher (péché)"],
  peche: ["pêche (fruit/poisson)", "péché (faute)"],
  // forme verbale ou nom
  age: ["âge (nom)", "âgé (adjectif)"],
  ages: ["âges (noms)", "âgés (adjectifs)"],
  agee: ["âgée (adjectif)"],
  jeune: ["jeune (jeune)"], // no accent — included to remind we don't auto-fix everything
};

// We sometimes also want to detect uppercase-without-accent at sentence start.
// E.g. "Etre" should be "Être", "Apres" -> "Après". Generated from HIGH_CONFIDENCE.

function preserveCase(word: string, accented: string): string {
  if (word === word.toUpperCase()) return accented.toUpperCase();
  if (word[0] === word[0].toUpperCase()) {
    return accented[0].toUpperCase() + accented.slice(1);
  }
  return accented;
}

function isAlreadyAccented(word: string): boolean {
  return /[À-ÿ]/.test(word);
}

const WORD_RE = /[A-Za-zÀ-ÿÀ-ſ]+/g;

export function detectMissingAccents(text: string): AccentFinding[] {
  const findings: AccentFinding[] = [];
  const lines = text.split(/\r?\n/);
  let inCodeFence = false;
  for (let li = 0; li < lines.length; li++) {
    const line = lines[li];
    if (line.startsWith("```")) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence) continue;

    let m: RegExpExecArray | null;
    WORD_RE.lastIndex = 0;
    while ((m = WORD_RE.exec(line)) !== null) {
      const word = m[0];
      if (isAlreadyAccented(word)) continue;
      const lower = word.toLowerCase();

      if (HIGH_CONFIDENCE_KEYS.has(lower)) {
        const accented = HIGH_CONFIDENCE_ACCENTS[lower];
        if (accented === lower) continue; // entry exists but no accent change (e.g., "infirmier")
        findings.push({
          type: "missing_accent",
          word,
          suggestion: preserveCase(word, accented),
          line: li + 1,
          col: m.index + 1,
          context: truncate(line, 120),
        });
      } else if (AMBIGUOUS_ACCENTS[lower]) {
        findings.push({
          type: "ambiguous_accent",
          word,
          suggestion: null,
          alternatives: AMBIGUOUS_ACCENTS[lower],
          line: li + 1,
          col: m.index + 1,
          context: truncate(line, 120),
        });
      }
    }
  }
  return findings;
}

function truncate(s: string, n: number): string {
  if (s.length <= n) return s;
  return s.slice(0, n - 1) + "…";
}
