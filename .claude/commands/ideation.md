---
description: Genere N idees de livres alignees avec un persona auteur
argument-hint: "<persona-slug> [n=10]"
allowed-tools: Read, Write, Edit, Bash(ls:*), Bash(mkdir:*), Glob, AskUserQuestion, WebSearch
---

# /ideation — Idees de livres pour un persona

Tu vas generer N idees de livres alignees avec un persona auteur existant et les ecrire dans `collections/<slug>/ideas/`.

## Argument

`$ARGUMENTS` peut contenir :
- un slug de persona (obligatoire)
- un nombre N d'idees (optionnel, defaut 10)

Si pas d'argument, liste les personas via `ls collections/` et demande lequel cibler (AskUserQuestion).

## Etapes

1. **Charger le persona**
   - Lire `collections/<slug>/PERSONA.md` : niche, themes, ton, public cible, brand_signals.
   - Lister les livres deja generes : `ls collections/<slug>/books/` -> recuperer les titres dans chaque `book.md` pour ne PAS proposer de doublons.
   - Lister les idees deja generees : `ls collections/<slug>/ideas/` -> meme principe, eviter de re-proposer.

2. **Cadrer la session** (AskUserQuestion)
   - Combien d'idees ? (defaut 10, sauf si donne en argument)
   - Angle prioritaire ? (ex: "challenge sur 30 jours", "mythes a deboulonner", "guide step-by-step", "histoires inspirantes")
   - Eviter quoi ? (themes deja couverts, formats deja exploites)
   - Faut-il une recherche tendances Amazon ? (oui/non — si oui, lance WebSearch sur "Amazon best sellers <niche> 2026" et derives)

3. **Generer les idees** (en interne, pas en sortie a l'utilisateur tant qu'il n'a pas valide)
   Pour chaque idee, prepare :
   - Titre principal + 2 variantes
   - Sous-titre
   - Pitch (3-4 lignes)
   - Public cible specifique (au-dela du public global du persona)
   - 5-8 chapitres pressentis (juste les titres)
   - Score d'alignement avec le persona (1-10) + 1 phrase de justification
   - Niveau de concurrence Amazon supposee (faible/moyen/eleve) + 1 phrase
   - Mots-cles longue traine (5-7) qu'on pourra utiliser pour les keywords KDP

4. **Pre-filtrer**
   - Ecarte toute idee score d'alignement < 7.
   - Recompose la liste a N idees, complete si necessaire.

5. **Restituer la shortlist en console** (table compacte) et demander a l'utilisateur :
   - lesquelles ecrire en fichier (toutes / un sous-ensemble / aucune)
   - s'il veut iterer sur un titre

6. **Ecrire les fichiers retenus**
   - Un fichier par idee dans `collections/<slug>/ideas/<YYYY-MM-DD>-<idea-slug>.md`
   - Frontmatter :
     ```yaml
     ---
     persona: <slug>
     created_at: <YYYY-MM-DD>
     status: idea
     alignment_score: <1-10>
     competition: <faible|moyen|eleve>
     ---
     ```
   - Body markdown :
     ```
     # <Titre>
     ## Sous-titre
     <sous-titre>
     ## Pitch
     <pitch>
     ## Public cible
     <public>
     ## Chapitres pressentis
     1. ...
     ## Mots-cles
     - ...
     ## Notes
     - score: <n>/10 — <justification>
     - concurrence: <niveau> — <justification>
     - titres alternatifs: ...
     ```

7. **Conclure**
   - Affiche le chemin de chaque fichier cree.
   - Suggere la suite : `/write-book <persona-slug> <idea-slug>`.

## Regles

- Toujours s'aligner sur le ton et le public du persona.
- Ne JAMAIS recopier un titre existant (verifier).
- Ne pas inventer des chiffres de marche : si tu n'as pas fait de WebSearch, le champ "concurrence" est une intuition heuristique, pas une donnee.
- **Anti-LLM footprints OBLIGATOIRE** : titres, sous-titres, pitches et mots-cles longue traine doivent respecter `.claude/anti-llm-footprints.md`. Pas de tirets cadratins/demi-cadratins comme connecteurs (utiliser virgules ou deux-points), pas de Title Case francais ("Atteindre la liberte financiere..." et non "Atteindre La Liberte Financiere..."), pas d'emojis, pas de "delve into", "transformateur", "veritable aventure", "voyage" generique. Ces titres se retrouveront tels quels sur Amazon — ils doivent passer pour des titres ecrits par l'auteur.
