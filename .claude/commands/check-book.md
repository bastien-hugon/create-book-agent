---
description: Linter qualite + footprints LLM + accents FR pour un book.md
argument-hint: "<path/to/book.md> [--fix=accents,llm,toc] [--no-info]"
allowed-tools: Read, Edit, Bash(npx tsx tools/*), Bash(grep:*), Bash(wc:*), Bash(find:*), Glob, AskUserQuestion
---

# /check-book — Verifier la qualite d'un book.md

Tu vas verifier la qualite d'un livre (`book.md`) sur 4 axes :

1. **Sommaire vs chapitres** — le sommaire annonce-t-il les bons chapitres dans le bon ordre ?
2. **Footprints LLM** — em-dash, Title Case francais, phrases bannies, emojis, adjectifs gonfles (cf. `.claude/anti-llm-footprints.md`).
3. **Accents francais manquants** — mots high-confidence (ex `liberte` -> `liberté`) + mots ambigus (à valider par l'utilisateur).
4. **Qualite generique** — double espaces, sauts de ligne, sauts de heading, repetitions, guillemets melanges, paragraphes trop longs.

L'outil deterministe `tools/check-book.ts` fait toutes les detections mecaniques. Toi tu orchestres : tu fais le tri, tu proposes les corrections, tu demandes confirmation, tu appliques.

## Argument

`$ARGUMENTS` :
- `<path/to/book.md>` (obligatoire) — chemin vers le fichier a verifier.
- `--fix=accents,llm,toc,quality` (optionnel) — applique automatiquement les corrections sur les categories listees apres confirmation.
- `--no-info` (optionnel) — masque la severite info (paragraphes longs, repetitions, guillemets melanges).

Si pas de chemin fourni, lister les `book.md` avec `find collections -name book.md` et demander.

## Etapes

### 1. Lancer le linter
```bash
npx tsx tools/check-book.ts <path> --json
```
Capture le JSON. Affiche en console le summary (errors / warnings / info) et le breakdown par categorie.

### 2. Confirmer le perimetre (AskUserQuestion)
- Quelles categories vas-tu corriger ?
  - `accents` (high-confidence uniquement, deterministe — recommande)
  - `accents-ambigus` (ambigus, demande mot par mot)
  - `llm` (em-dash, Title Case, phrases bannies, adjectifs)
  - `toc` (sommaire vs chapitres)
  - `quality` (double espaces, sauts de ligne, etc.)
- Tu peux passer plusieurs categories en multiSelect.

### 3. Sommaire (toc)
Si `toc.toc_chapter_mismatch` ou `toc.toc_order_mismatch` ou `toc.toc_missing_in_body` :
- Affiche le diff cote-a-cote (sommaire annonce vs corps reel).
- Demande a l'utilisateur (AskUserQuestion) :
  - "Reecrire le sommaire d'apres les chapitres reels" (recommande)
  - "Renommer les chapitres pour matcher le sommaire"
  - "Skip"
- Selon le choix, applique via Edit sur le bon endroit du fichier.

### 4. Footprints LLM (llm)
Pour chaque finding error :
- **em_dash / en_dash** : afficher la ligne + col, proposer une reformulation contextuelle (virgule, deux-points, point selon le sens). Confirmer via AskUserQuestion (option groupee : "Tout fixer en remplacant par des virgules" + "Decider au cas par cas").
- **title_case_fr** : recapitaliser correctement (premier mot + noms propres + acronymes). Demander confirmation par heading.
- **emoji** / **decorative_md** : supprimer. Confirmation groupee.
- **banned_phrase_fr / en** : montrer chaque occurrence avec contexte ; demander reformulation phrase par phrase si peu nombreux, ou skipper si plus de 20.
- **banned_word_overuse** : montrer toutes les occurrences ; demander a l'utilisateur quelles garder (au plus 1) et lesquelles substituer. Pour les substitutions, proposer 3 alternatives par occurrence.

### 5. Accents (accents)
**Strategie** :
- D'abord les **missing_accent** (high-confidence) : grouper par mot, par exemple "liberte (12 occurrences) -> liberté ?". Confirmer par batch (AskUserQuestion multiSelect avec un item par mot unique).
- Pour chaque mot confirme, faire un Edit avec `replace_all: true` (mais en respectant la casse — utiliser le suggestion exact retourne par l'outil, qui preserve la casse).

> Attention casse : `Edit replace_all` est case-sensitive. Si le fichier contient "liberte", "Liberte", "LIBERTE", il faut faire 3 Edit appels distincts pour preserver les variantes.

**Implementation pratique** :
1. Recupere depuis le JSON les findings `accents.missing_accent`.
2. Regroupe par `word` (forme exacte d'origine) — pas par lemme.
3. Pour chaque entree unique, confirme en batch.
4. Applique chaque substitution avec Edit `replace_all: true`.
5. Re-run le linter pour verifier qu'on est descendu a 0 missing_accent (ou n'a fait croitre que les ambigus).

**Accents ambigus** :
- Ne pas auto-fixer. Pour chaque occurrence, montrer la ligne complete et demander quelle accentuation appliquer (AskUserQuestion avec les alternatives renvoyees par l'outil).
- Limiter a 20 occurrences par session pour ne pas saturer ; si plus, signaler et arreter.

### 6. Qualite (quality)
- **double_space** : auto-fix (Edit `replace_all: true` sur "  " -> " "). Confirmer.
- **blank_lines** : auto-fix (collapser a 2 sauts de ligne max). Confirmer en batch.
- **heading_skip** : pas d'auto-fix. Lister, demander a l'utilisateur quel niveau ajuster.
- **missing_space_after_punct** : afficher chaque occurrence ; auto-fix possible avec un regex Edit, mais demander confirmation (risque de toucher des URLs).
- **mixed_quotes** : pas d'auto-fix par defaut. Demander a l'utilisateur quelle convention adopter (« » FR ou " " neutre) puis appliquer en bulk.
- **word_repetition** / **long_paragraph** : info-only, pas d'auto-fix. Lister pour information ; suggerer une reecriture manuelle des paragraphes les plus problematiques.

### 7. Re-run et rapport final
Apres toutes les corrections :
```bash
npx tsx tools/check-book.ts <path> --no-info
```
Verifier que le nb d'erreurs a baisse.

Afficher un rapport final :
```
Avant : X erreurs, Y warnings, Z info
Apres : X' erreurs, Y' warnings, Z' info

Categories restantes (a investiguer manuellement) : ...
```

Et mettre a jour le frontmatter du book si pertinent (status: ready -> "ready-checked" ? non, reste "ready" ; juste signaler "linter passe le YYYY-MM-DD" dans le frontmatter optionnel `last_check: <date>`).

## Regles
- **Ne jamais modifier le contenu sans confirmation utilisateur**, meme pour les fixes "evidents".
- **Toujours respecter la casse** sur les substitutions d'accents.
- **Lire `.claude/anti-llm-footprints.md`** au debut pour avoir le contexte des regles.
- **Idempotence** : la commande doit pouvoir etre relancee sans re-poser les memes questions sur les fixes deja appliques.
- **Si le linter retourne 0 error et que l'utilisateur ne demande rien de plus**, c'est OK : afficher un OK vert et s'arreter.
- **Pas de panique sur les "info"** : 30 paragraphes longs ne sont pas un probleme bloquant ; c'est une matiere a relecture humaine.
- **Toujours re-run a la fin** pour verifier l'etat final.
