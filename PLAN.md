# Create Book Agent — PLAN V1

Industrialiser la création de livres Amazon KDP (poche) + Kindle via Claude Code, avec une interface web locale read-only pour monitorer le catalogue.

---

## 1. Vision produit

Pipeline en 4 étapes, chacune pilotée par une commande Claude Code :

```
/persona  →  /ideation  →  /write-book  →  /output-book
   │            │              │                │
PERSONA.md   ideas/*.md     book.md       book.pdf + book.epub
                                          + covers PNG
                                          + KDP metadata
```

La **source de vérité d'un livre est son `book.md`**. Tout le reste (PDF, EPUB, couvertures, métadonnées KDP) en est dérivé et peut être régénéré.

L'interface web (Vite + React, local, F5 pour rafraîchir) parcourt l'arborescence `collections/` et restitue un dashboard de monitoring read-only : statut, métadonnées KDP prêtes à copier-coller, prévisualisations de couverture, liens vers les fichiers générés.

---

## 2. Arborescence du repo

```
create-book-agent/
├── .claude/
│   ├── commands/
│   │   ├── persona.md            # /persona — créer un auteur
│   │   ├── ideation.md           # /ideation — générer des idées de livres
│   │   ├── write-book.md         # /write-book — rédiger un livre complet
│   │   └── output-book.md        # /output-book — produire les livrables KDP
│   ├── agents/                   # sous-agents spécialisés (ideation, redaction, kdp)
│   └── settings.json             # permissions
├── collections/
│   └── {Author Slug}/            # ex: "Hugo Montclair"
│       ├── PERSONA.md            # identité de l'auteur (source de vérité)
│       ├── ideas/
│       │   └── {YYYY-MM-DD}-{slug}.md
│       └── books/
│           └── {book-slug}/
│               ├── book.md       # ★ source de vérité du livre (frontmatter + contenu)
│               ├── kdp.md        # metadata KDP (description, keywords, BISAC, prix…)
│               ├── covers/
│               │   ├── kindle.html        # HTML standalone, bouton "Export PNG"
│               │   ├── kindle.png         # capture exportée
│               │   ├── paperback.html     # HTML avec spine calculé
│               │   └── paperback.png
│               └── output/
│                   ├── book.pdf  # intérieur poche prêt KDP
│                   └── book.epub # Kindle
├── tools/                        # scripts Node invoqués par les commandes
│   ├── kdp-cover-calculator.ts   # dimensions exactes (cf. KDP)
│   ├── render-cover.ts           # remplit un template HTML
│   ├── html-to-png.ts            # Playwright headless → PNG 300 DPI
│   ├── md-to-pdf.ts              # book.md → PDF intérieur (Pandoc/Puppeteer)
│   ├── md-to-epub.ts             # book.md → EPUB (Pandoc)
│   └── lib/
│       ├── trim-sizes.ts         # constantes KDP
│       └── frontmatter.ts        # parsing YAML
├── templates/
│   ├── covers/
│   │   ├── kindle.html.hbs       # template Handlebars couverture Kindle
│   │   └── paperback.html.hbs    # template (back + spine + front)
│   ├── pdf/
│   │   └── interior.css          # styles impression poche
│   └── epub/
│       └── style.css
├── web/                          # interface monitoring locale
│   ├── src/
│   ├── vite.config.ts            # plugin custom expose /api/* (lecture FS)
│   └── package.json
├── examples/                     # PDF/EPUB existants (référence)
├── PLAN.md                       # ce document
├── README.md
├── package.json                  # scripts: dev:web, build, ...
└── .gitignore
```

---

## 3. Format des fichiers source

### 3.1 `PERSONA.md`

```markdown
---
name: Hugo Montclair
slug: hugo-montclair
asin: B0FDGXH4TX
amazon_url: https://www.amazon.fr/stores/Hugo-Montclair/author/B0FDGXH4TX
language: fr
niche: finances personnelles, développement personnel
target_audience: 25-45 ans, francophones, salariés en quête de liberté financière
tone: pédagogue, motivant, direct, concret
voice: tutoie le lecteur, exemples chiffrés, pas de jargon
themes:
  - liberté financière
  - habitudes
  - investissement passif
brand_signals:
  - chapitres courts (5-8 min de lecture)
  - exercices pratiques en fin de chapitre
  - listes numérotées
recurring_patterns:
  - ouverture par anecdote
  - fermeture par to-do actionnable
---

# Hugo Montclair

## Bio courte
[…]

## Bio longue
[…]

## Style éditorial
[…]

## Couverture & charte visuelle
- Palette: doré/noir/crème
- Typo titre: Playfair Display
- Typo corps: Lora
[…]
```

### 3.2 `book.md`

```markdown
---
title: 30 Jours pour que l'argent travaille pour vous
subtitle: Le guide express vers l'indépendance financière
author: Hugo Montclair
persona: hugo-montclair
language: fr
status: draft | writing | ready | published
trim_size: "5x8"          # pouces (KDP)
paper_type: cream         # white | cream | color-standard | color-premium
interior_type: bw         # bw | color
estimated_pages: 180
target_word_count: 32000
created_at: 2026-05-08
---

# 30 Jours pour que l'argent travaille pour vous

## Introduction
[…]

## Chapitre 1 — Jour 1 : …
[…]
```

### 3.3 `kdp.md`

```markdown
---
book: 30-jours-argent-travaille
language: fr
marketplace: amazon.fr
price_eur_kindle: 4.99
price_eur_paperback: 12.99
royalty: 70
isbn_kindle: null         # KDP-assigned
isbn_paperback: null
bisac_categories:
  - BUS050000  # Business & Economics / Personal Finance / General
  - SEL027000  # Self-Help / Personal Growth / Success
keywords:
  - liberté financière
  - argent passif
  - finances personnelles
  - investir débutant
  - mindset argent
  - 30 jours challenge
  - indépendance financière
age_range: adult
contains_ai: assisted     # none | assisted | generated
---

## Titre (max 200)
30 Jours pour que l'argent travaille pour vous

## Sous-titre (max 200)
Le guide express vers l'indépendance financière

## Description (max 4000 caractères, HTML autorisé : <b> <i> <ul> <li> <p> <br>)
<p><b>Et si en 30 jours vous repreniez le contrôle de votre argent ?</b></p>
[…]

## Bullet points auteur (Author Central)
- […]
- […]

## A+ Content suggestions
[…]
```

---

## 4. Commandes Claude Code

Toutes les commandes vivent dans `.claude/commands/*.md` et peuvent invoquer des **sous-agents** dédiés (`.claude/agents/*.md`) pour les tâches longues (rédaction de chapitres notamment, afin d'éviter la dilution de contexte).

### 4.1 `/persona [nom optionnel]`

**But** : créer un nouveau dossier `collections/{Author Slug}/` avec un `PERSONA.md` complet.

**Flux** :
1. Si pas d'argument, demander le nom de l'auteur.
2. Demander interactivement (`AskUserQuestion`) :
   - Niche / thématique
   - Public cible
   - Ton et voix
   - Langue
   - URL Amazon Author Central existante (optionnel) → si fournie, fetcher pour extraire ASIN, photo, livres déjà publiés
   - Charte visuelle (couleurs, typo)
3. Générer `PERSONA.md` (frontmatter + sections markdown).
4. Créer la structure : `collections/{slug}/{ideas,books}/`.

### 4.2 `/ideation [persona-slug] [nombre=10]`

**But** : générer N idées de livres alignées avec un persona.

**Flux** :
1. Lire `PERSONA.md` du persona.
2. Lire les livres déjà publiés (pour ne pas répéter).
3. (Optionnel) Web search rapide de tendances Amazon dans la niche.
4. Générer N fichiers `collections/{slug}/ideas/{YYYY-MM-DD}-{idea-slug}.md` avec :
   - Titre proposé + 2 alternatives
   - Pitch 3 lignes
   - Public cible spécifique
   - 3-5 chapitres pressentis
   - Score d'alignement persona (1-10) + justification
   - Niveau de concurrence supposé sur Amazon

### 4.3 `/write-book [persona-slug] [idea-slug | --pitch "…"]`

**But** : produire un `book.md` complet à partir du persona et d'un pitch. **Mode séquentiel, un seul agent**, avec confirmations à chaque étape majeure pour cohérence stylistique maximale.

**Flux** :
1. Lire le `PERSONA.md` et l'idée (ou le pitch CLI). Confirmer la cible.
2. Produire un plan détaillé (titre final, sous-titre, TOC, objectif par chapitre, longueur cible). **Confirmation utilisateur** (`AskUserQuestion`) avant d'attaquer la rédaction.
3. Rédiger l'introduction. **Confirmation utilisateur** (validation du ton).
4. Pour chaque chapitre **séquentiellement** :
   - L'agent garde en contexte : persona, plan complet, intro validée, résumé court (3-5 lignes) des chapitres précédents déjà écrits.
   - Rédige le chapitre.
   - Met à jour le résumé court du chapitre fraîchement écrit dans un fichier de travail `book.md.notes` (jeté à la fin) pour ne pas avoir à recharger le texte intégral des chapitres précédents.
5. Rédiger la conclusion.
6. Agréger en un unique `book.md` avec frontmatter (status: ready, trim_size, paper_type, etc.).
7. Estimer `pages` à partir du word count → utilisé par le cover calculator.

> Pourquoi séquentiel : le style et le rythme se construisent par contagion d'un chapitre à l'autre. Sous-agents parallèles produisent un livre techniquement correct mais légèrement « patchwork ». On privilégie la cohérence quitte à être plus lent.

### 4.4 `/output-book [path/to/book.md]`

**But** : produire tous les livrables KDP à partir d'un `book.md`. **Très interactif** : confirmation à chaque étape majeure (trim_size/paper avant rendu PDF, validation des couvertures avant capture PNG, validation des keywords/catégories avant écriture de `kdp.md`).

**Étapes** (séquentielles, idempotentes) :

1. **Parsing** : lire `book.md` + frontmatter, valider (status ≥ ready).
2. **PDF intérieur poche** : `tools/md-to-pdf.ts`
   - Pandoc → HTML → Puppeteer → PDF aux dimensions exactes du trim_size (ex 5×8") avec marges KDP (intérieur 0.375", extérieur 0.25", haut/bas 0.5").
   - Polices embarquées, justification, césure FR/EN.
   - Pagination, en-têtes/pieds de page (titre + n° de page), TOC.
3. **EPUB Kindle** : `tools/md-to-epub.ts`
   - Pandoc → EPUB3 avec CSS, cover XHTML, métadonnées Dublin Core.
4. **Cover calculator** : `tools/kdp-cover-calculator.ts`
   - Recalcule spine/bleed/total à partir du nombre de pages réel du PDF généré.
5. **Génération HTML couvertures** : `tools/render-cover.ts`
   - Kindle : front cover seule, ratio 1.6:1 (1600×2560 px logiques).
   - Paperback : back + spine + front, dimensions calculées en pouces × 300 DPI.
   - Templates Handlebars dans `templates/covers/` ; injecte titre, sous-titre, auteur, palette persona, blurb.
   - Bouton intégré "Export PNG" (html2canvas) pour usage manuel.
6. **Capture PNG automatique** : `tools/html-to-png.ts`
   - Playwright headless ouvre le HTML, attend les fonts, screenshot à 300 DPI.
   - Sauvegarde `kindle.png` et `paperback.png`.
7. **Métadonnées KDP** : génère ou met à jour `kdp.md`
   - Description (3 variantes A/B/C), 7 keywords optimisés (basés sur niche + titre, avec heuristiques de longue traîne), 2 catégories BISAC, prix suggéré selon nb de pages et marketplace.
8. **Rapport final** : récap console + chemins relatifs des livrables.

---

## 5. Calculs KDP (cover calculator)

Référence : <https://kdp.amazon.com/fr_FR/cover-calculator>.

### 5.1 Constantes

```ts
// tools/lib/trim-sizes.ts
export const BLEED_INCH = 0.125;
export const DPI = 300;

export const SPINE_PER_PAGE = {
  bw_white:        0.002252, // pouces / page
  bw_cream:        0.0025,
  color_standard:  0.002252,
  color_premium:   0.002347,
} as const;

export const TRIM_SIZES = {
  "5x8":      { w: 5,    h: 8    },
  "5.06x7.81":{ w: 5.06, h: 7.81 },
  "5.25x8":   { w: 5.25, h: 8    },
  "5.5x8.5":  { w: 5.5,  h: 8.5  },
  "6x9":      { w: 6,    h: 9    }, // le plus utilisé non-fiction
  "6.14x9.21":{ w: 6.14, h: 9.21 },
  "6.69x9.61":{ w: 6.69, h: 9.61 },
  "7x10":     { w: 7,    h: 10   },
  "7.44x9.69":{ w: 7.44, h: 9.69 },
  "7.5x9.25": { w: 7.5,  h: 9.25 },
  "8x10":     { w: 8,    h: 10   },
  "8.25x6":   { w: 8.25, h: 6    },
  "8.25x8.25":{ w: 8.25, h: 8.25 },
  "8.5x8.5":  { w: 8.5,  h: 8.5  },
  "8.5x11":   { w: 8.5,  h: 11   },
} as const;
```

### 5.2 Formules

```
spine_width   = pages × SPINE_PER_PAGE[paper_key]
cover_width   = trim_w × 2 + spine_width + BLEED_INCH × 2
cover_height  = trim_h + BLEED_INCH × 2

px(value_in_inches) = round(value_in_inches × DPI)
```

### 5.3 Couverture Kindle (eBook)

- Recommandé : **1600 × 2560 px** (ratio 1.6:1).
- Min côté court : 1000 px. Max : 10 000 × 10 000.
- Format JPEG ou TIFF, < 50 MB.
- Marge de sécurité texte : 5 % du bord intérieur.

### 5.4 Marges intérieur poche (PDF)

- Bleed : 0.125" si fond perdu (sinon non requis).
- Marge intérieure (gutter) recommandée selon nb de pages :
  - ≤ 150 p : 0.375"
  - 151-300 : 0.5"
  - 301-500 : 0.625"
  - 501-700 : 0.75"
  - 701+ : 0.875"
- Marges extérieures, haut, bas : 0.25" minimum, on prendra **0.5"** par défaut pour le confort de lecture.

---

## 6. Pipeline de rendu couverture (HTML → PNG)

1. Le template Handlebars reçoit le contexte :
   ```ts
   {
     title, subtitle, author,
     palette: { primary, secondary, accent, bg, fg },
     fonts: { display, body },
     blurb,           // 4e de couv (paperback)
     barcode_isbn,    // facultatif
     dims: {
       cover_w_in, cover_h_in, spine_w_in,
       cover_w_px, cover_h_px, spine_w_px,
       safe_text_in: 0.25, // marge texte
     }
   }
   ```
2. Le HTML utilise du CSS absolute positioning en pouces (`@page { size: <w>in <h>in }`), polices via `@font-face` ou Google Fonts.
3. Bouton manuel "Export PNG" embarqué (html2canvas) → utile pour des retouches manuelles dans le navigateur.
4. Pour la génération automatique, Playwright :
   ```ts
   await page.setViewportSize({ width: cover_w_px, height: cover_h_px });
   await page.goto('file://...cover.html');
   await page.evaluate(() => document.fonts.ready);
   await page.screenshot({ path: 'cover.png', omitBackground: false });
   ```

---

## 7. Web app de monitoring

**Stack** : Vite + React + TypeScript + TailwindCSS. **100 % local, read-only**.

### 7.1 Architecture

- Un **plugin Vite custom** ajoute des endpoints `/api/*` qui lisent directement le FS (`collections/`).
- Aucun backend séparé — un seul process Vite.
- F5 dans le navigateur recharge les données (les .md sont relus).
- Optionnel : watcher chokidar → SSE pour rafraîchir auto sans F5 (V1.1).

### 7.2 Endpoints

```
GET /api/collections                     → liste personas
GET /api/collections/:slug               → persona + ideas + books
GET /api/collections/:slug/books/:book   → book.md + kdp.md + chemins covers/output
GET /api/file?path=…                     → renvoie un fichier (PDF/PNG/EPUB) avec content-type
```

### 7.3 Pages

| Route | Contenu |
|---|---|
| `/` | Cartes des collections (auteur, n° livres, statuts) |
| `/c/:slug` | Persona affiché + 3 onglets : Ideas / Writing / Published |
| `/c/:slug/b/:book` | Détail livre : metadata KDP prête à copier (avec bouton "Copier"), prévisualisation des 2 couvertures (iframe HTML + PNG fallback), liens vers PDF/EPUB |

### 7.4 UX clé

- Champs KDP affichés tels qu'attendus par Amazon (titre, sous-titre, description HTML, 7 keywords, 2 catégories BISAC) avec **bouton copier individuel** par champ.
- Compteurs de caractères avec limite (description 4000, titre 200).
- Aperçu couverture cliquable → ouvre le HTML dans un nouvel onglet (le bouton Export PNG y est).
- Status badges : `draft`, `writing`, `ready`, `published`.

---

## 8. Stack technique

| Domaine | Choix | Justification |
|---|---|---|
| Runtime scripts | Node 22 + tsx | Idiomatic, dispo partout |
| PDF interior | Pandoc + Puppeteer (Chromium) | Contrôle CSS fin pour KDP |
| EPUB | Pandoc | Standard, métadonnées Dublin Core natives |
| HTML→PNG | Playwright | Plus stable que Puppeteer pour fonts |
| Templates | Handlebars | Simple, pas de runtime React inutile |
| Web app | Vite + React + Tailwind | Demandé, rapide, F5-friendly |
| Markdown parsing | gray-matter + remark | Parse frontmatter + AST |
| Validation | zod | Frontmatter typé |

Dépendances binaires externes :
- `pandoc` (Homebrew : `brew install pandoc`)
- `chromium` via Playwright (`npx playwright install chromium`)

---

## 9. Étapes d'implémentation (ordre d'exécution)

1. **Scaffolding** : `package.json`, `tsconfig.json`, `.gitignore`, `README.md`.
2. **Sous-modules tools** :
   - `tools/lib/trim-sizes.ts` (constantes)
   - `tools/lib/frontmatter.ts`
   - `tools/kdp-cover-calculator.ts` (CLI)
3. **Templates** : `templates/covers/{kindle,paperback}.html.hbs` + CSS PDF.
4. **Tools de rendu** : `render-cover.ts`, `html-to-png.ts`, `md-to-pdf.ts`, `md-to-epub.ts`.
5. **Commandes Claude Code** :
   - `.claude/settings.json` (permissions Bash/Write/Read)
   - `.claude/commands/persona.md`
   - `.claude/commands/ideation.md`
   - `.claude/commands/write-book.md` (+ sous-agents `architect.md`, `chapter-writer.md`)
   - `.claude/commands/output-book.md`
6. **Web app** :
   - Scaffold Vite + React + Tailwind
   - Plugin Vite `/api/*`
   - Pages Home / Collection / Book
7. **Test bout-en-bout** :
   - Recréer le persona "Hugo Montclair" via `/persona`
   - Rejouer une idée puis `/write-book` sur un sujet court
   - `/output-book` et vérifier PDF + EPUB + PNGs
   - Lancer la web app et vérifier l'affichage

---

## 10. Hors périmètre V1 (pour mémoire)

- Édition depuis la web app (V1 = read-only).
- Upload automatique vers KDP (pas d'API publique stable).
- Génération d'illustrations intérieures.
- Multi-langue d'un même livre (un livre = une langue).
- Statistiques de ventes (nécessiterait l'API KDP Reports).
- Versioning Git automatique des `book.md`.

---

## 11. Décisions à confirmer avant build

Aucune bloquante. Hypothèses prises :
- **Auteur principal francophone** par défaut (Marketplace `amazon.fr`).
- **Format poche par défaut 5×8"** papier crème — modifiable par livre via frontmatter.
- **Pandoc requis** comme dépendance système (le repo lèvera une erreur explicite si absent).
- **Pas de ISBN auto** : on utilise les ISBN gratuits KDP, donc champ `null` dans `kdp.md` jusqu'à publication.
