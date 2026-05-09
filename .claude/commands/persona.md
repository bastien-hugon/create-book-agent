---
description: Cree un nouveau persona d'auteur (PERSONA.md + arborescence de collection)
argument-hint: "[nom de l'auteur]"
allowed-tools: Read, Write, Edit, Bash(ls:*), Bash(mkdir:*), AskUserQuestion, WebFetch
---

# /persona — Creer un persona d'auteur

Tu vas creer un nouveau persona d'auteur dans `collections/<slug>/`. La source de verite d'un auteur est son `PERSONA.md` ; tout livre futur de cet auteur s'y reference via le champ `persona`.

## Argument

`$ARGUMENTS` peut contenir :
- un nom d'auteur (ex: "Hugo Montclair")
- une URL Amazon Author Central (ex: https://www.amazon.fr/stores/Hugo-Montclair/author/B0FDGXH4TX)
- rien (tu demanderas)

## Etapes

1. **Identifier l'auteur**
   - Si `$ARGUMENTS` est une URL Amazon Author Central, fetch la page (avec WebFetch) pour extraire :
     - nom affiche
     - ASIN (dans l'URL apres `/author/`)
     - bio publique
     - liste des livres deja publies (titres, dates si visibles)
   - Sinon, demande le nom de l'auteur a l'utilisateur via AskUserQuestion (champ libre).
   - Calcule le slug : minuscules, accents retires, espaces -> tirets. Ex: "Hugo Montclair" -> "hugo-montclair".

2. **Verifier qu'il n'existe pas deja**
   - `ls collections/` pour lister les personas existants.
   - Si le nom (ou un slug proche) existe deja, demande s'il faut ecraser ou choisir un autre nom.

3. **Recolter les attributs cles** (AskUserQuestion, regroupe les questions par batches de 3-4)
   - Niche / thematique principale
   - Public cible (age, profession, situation)
   - Langue (fr / en, defaut fr)
   - Ton (pedagogue, militant, intime, distant, etc.)
   - Voix (tutoie / vouvoie, niveau de langue, signature stylistique)
   - 3 a 5 themes recurrents
   - Brand signals (chapitres courts ? exercices ? listes ? citations ?)
   - Patterns recurrents (ouverture/fermeture type)
   - Charte visuelle :
     - palette (primary, secondary, accent, bg, fg) — accepte des couleurs nommees ou hex
     - typo titre (display) et corps (body) — defaut "Playfair Display" / "Lora"
   - URL Amazon Author Central (si pas deja fournie)

4. **Creer l'arborescence**
   ```bash
   mkdir -p "collections/<slug>/ideas"
   mkdir -p "collections/<slug>/books"
   ```

5. **Ecrire `collections/<slug>/PERSONA.md`** avec ce frontmatter exact :
   ```yaml
   ---
   name: <nom complet>
   slug: <slug>
   asin: <asin ou null>
   amazon_url: <url ou null>
   language: <fr|en>
   niche: <texte court>
   target_audience: <texte court>
   tone: <texte court>
   voice: <texte court>
   themes:
     - ...
   brand_signals:
     - ...
   recurring_patterns:
     - ...
   palette:
     primary: "#..."
     secondary: "#..."
     accent: "#..."
     bg: "#..."
     fg: "#..."
   fonts:
     display: "Playfair Display"
     body: "Lora"
   kdp_defaults:
     # Reutilises automatiquement par /output-book pour pre-remplir kdp.md
     # et par /publish-book pour eviter les questions repetees a chaque livre
     kdp_select: true              # Kindle ebook : exclusivite Amazon 90j + KU
     drm: false                    # Kindle ebook : pas de DRM (defaut indie)
     paper_finish: matte           # Paperback : matte | glossy
     ai_tools: [Claude]            # Outils IA pour la disclosure (1-3 noms)
     ai_text_level: certain_heavy  # certain_minimal | certain_heavy | all_minimal | all_heavy
     ai_images_level: aucun
     ai_translations_level: aucun
   ---
   ```
   Puis ecris ces sections en markdown :
   - `# <Nom>`
   - `## Bio courte` (3-4 lignes — pour la 4e de couverture)
   - `## Bio longue` (10-15 lignes — pour Author Central)
   - `## Style editorial` (paragraphe sur la voix, exemples concrets)
   - `## Couverture & charte visuelle` (palette + typo + ambiance)
   - `## Livres deja publies` (liste si fournie ou recuperee, sinon section vide)
   - `## Notes internes` (idees, contraintes, themes a explorer ou eviter)

6. **Confirmer le resultat**
   - Affiche le chemin du fichier cree, l'arborescence creee, et propose la suite logique : `/ideation <slug>`.

## Regles

- Toujours utiliser le slug (kebab-case sans accents) pour les chemins de dossiers et le champ `slug`.
- Garder le nom d'origine (avec accents, espaces) dans le champ `name` et les titres.
- Ne pas inventer de bio si l'utilisateur ne fournit rien : laisser des `TODO` explicites.
- Toujours valider avec l'utilisateur avant d'ecrire le fichier.
- **Anti-LLM footprints OBLIGATOIRE** : la `## Bio courte` (4e de couv) et la `## Bio longue` (Author Central) doivent respecter `.claude/anti-llm-footprints.md`. Pas de tirets cadratins/demi-cadratins, pas de Title Case francais, pas d'emojis, pas de "veritable aventure", "transformateur", "embrasser le changement". Ces bios sont lues sur Amazon par les lecteurs ET les detecteurs IA — elles doivent passer pour ecrites par l'auteur lui-meme.
