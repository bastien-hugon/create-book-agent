---
description: Produit les livrables KDP a partir d'un book.md (PDF, EPUB, couvertures, kdp.md)
argument-hint: "<path/to/book.md>"
allowed-tools: Read, Write, Edit, Bash(ls:*), Bash(mkdir:*), Bash(npm run:*), Bash(npx tsx:*), Bash(tsx tools/*), Bash(pandoc:*), Bash(open:*), Bash(file:*), Bash(wc:*), Glob, AskUserQuestion
---

# /output-book — Generer tous les livrables KDP

Tu vas produire, a partir d'un `book.md` valide, l'ensemble des fichiers prets pour publication Amazon KDP. **Tres interactif** : confirmation a chaque etape majeure.

## Argument

`$ARGUMENTS` doit etre un chemin vers `book.md` (ex: `collections/hugo-montclair/books/30-jours-argent/book.md`).

Si manquant, lister les `book.md` avec `find collections -name book.md` et demander lequel cibler.

## Etapes

### 1. Pre-requis
- Verifier les binaires : `npm run doctor`. Si pandoc ou Chromium manque, arreter et expliquer.
- Lire le `book.md` :
  - status doit etre `ready` ou `published`. Si `draft`/`writing`, demander confirmation pour continuer.
- Compter les mots reels (`wc -w`) et reestimer les pages : `mots / 250` arrondi superieur.
- **Verification stricte titre + sous-titre KDP** : `title.length + 2 + subtitle.length ≤ 200` (KDP insere ": " entre eux, count combine).
  - Si depasse, proposer 2 strategies de trim au choix :
    - Remplacer " : " par ", " dans le sous-titre (gain 1 char).
    - Couper le sous-titre a la derniere virgule avant `200 - title.length - 2`.
  - Mettre a jour `book.md` ET `kdp.md` avec le sous-titre trimme avant de continuer.

### 2. Confirmer la fiche technique (AskUserQuestion)
- trim_size (defaut frontmatter — proposer aussi 6x9 pour non-fiction premium)
- paper_type (defaut bw_cream)
- nombre de pages estime (montrer le calcul)
- marketplace cible (amazon.fr / amazon.com / both)
- type de livre (ebook seul / poche seul / les deux)

Si un champ change, mettre a jour le frontmatter de `book.md` puis continuer.

### 3. PDF interieur
- Lancer : `npx tsx tools/md-to-pdf.ts <path/to/book.md>`
- Verifier la sortie : nb de pages reel renvoye par le tool.
- Mettre a jour `estimated_pages` dans `book.md` avec le compte reel (necessaire pour le calcul de spine ensuite).
- Confirmer avec l'utilisateur que le PDF est ouvrable (`open <chemin>` macOS) avant de continuer.
- **Mise en page** : le PDF interieur NE DOIT PAS contenir de running header repete (ni le nom de l'auteur ni le titre du livre en haut/bas de chaque page). Seuls les numeros de page sont autorises. Si le PDF affiche "Hugo Montclair / Atteindre la liberte..." ou equivalent en tete de chaque page, c'est un bug a corriger dans `tools/md-to-pdf.ts` avant de poursuivre.
- **Structure obligatoire** : le PDF doit commencer par
  1. une **page de titre dediee** (titre + sous-titre + auteur centres, seuls sur la page),
  2. une **page de sommaire dediee** (`## Sommaire` du book.md, seul sur sa page),
  3. puis le contenu du livre (`## Introduction`, chapitres, conclusion).
  Cette mise en forme est gere par `tools/md-to-pdf.ts` (injection d'une `<section class="title-page">` + strip du premier `<h1>` du fragment Pandoc) et par `templates/pdf/interior.css` (`page-break-after` sur la title page et apres l'OL du sommaire). Si l'utilisateur signale un titre + sommaire qui se chevauchent ou qui partagent une page avec l'introduction, c'est un bug a corriger dans ces deux fichiers avant de poursuivre.

### 4. EPUB Kindle
- Lancer : `npx tsx tools/md-to-epub.ts <path/to/book.md>` (sans cover pour l'instant — on l'ajoutera apres avoir genere kindle.png).

### 5. Calcul de la couverture
- Lancer : `npx tsx tools/kdp-cover-calculator.ts --book <book.md> --pages <pages-reelles>`
- Afficher en console les dimensions calculees (spine, cover_w, cover_h en pouces et px).

### 5bis. Texte de 4e de couverture (OBLIGATOIRE avant render)
La 4e de couverture broche affiche un **hook** (1 phrase punchy en gros italique) et un **blurb** (2-4 paragraphes). Sans ces deux elements, `render-cover.ts` retombe sur du texte placeholder qui finit dans le PNG. **Generer ces textes ICI, pas plus tard.**

- **Hook** : 1 phrase de 6-12 mots, accrocheuse, qui resume la promesse. Pas de question rhetorique vide ("Et si...?"). Pas de superlatif ("le meilleur guide"). Format direct.
- **Blurb** : 120-180 mots reels (compter), 2-4 paragraphes courts qui tiennent dans le panneau arriere du paperback (largeur trim - safe area). Plus long = debordement visuel.
  - Para 1 : douleur concrete du lecteur (chiffres, situation reelle).
  - Para 2 : ce que le livre apporte (methode, structure, livrables).
  - Para 3 (optionnel) : preuve / specificite / pour qui.
  - Para final : phrase courte qui ferme.
- **Anti-LLM footprints** : meme regles que `kdp.md` (cf. `.claude/anti-llm-footprints.md`). Pas de tirets cadratins, pas de "veritable", "transformateur", "il est important de noter", etc.
- **Proposer 2 variantes** au choix via AskUserQuestion (hook + blurb ensemble), preview obligatoire dans la question. Permettre "iterer" comme reponse "Other" pour relancer.
- Une fois valide :
  - Ecrire le blurb (paragraphes uniquement, sans le hook, sans frontmatter) dans `<book-dir>/blurb.txt`.
  - Garder le hook en variable pour la commande render-cover.
- Si `<book-dir>/blurb.txt` existe deja, le lire et proposer "reutiliser tel quel / regenerer". Idem pour le hook s'il a ete sauve dans `kdp.md` (champ `back_cover_hook` du frontmatter).

### 6. Generation HTML des couvertures
- Lancer **avec le blurb et le hook** generes a l'etape 5bis :
  ```
  npx tsx tools/render-cover.ts --book <book.md> --blurb <book-dir>/blurb.txt --hook "<hook genere>"
  ```
  Sans ces deux flags, le PNG affichera "Description de 200 mots..." dans la 4e de couverture. **Bloquer l'execution si `blurb.txt` n'existe pas a ce stade.**
- Cela ecrit `covers/kindle.html` et `covers/paperback.html`.
- **Confirmation interactive** : `open` les deux HTML dans le navigateur. Demander a l'utilisateur si le rendu est OK ou s'il faut iterer (modifier la palette, le titre affiche, le blurb, le hook).
- Si itera, proposer :
  - editer la palette dans `PERSONA.md`
  - regenerer le blurb/hook (retour etape 5bis) puis re-render

### 7. Capture PNG automatique + conversion JPG/PDF
Une fois le HTML valide :
- Lancer pour Kindle :
  ```
  npx tsx tools/html-to-png.ts --html <covers/kindle.html> --out <covers/kindle.png> --width 1600 --height 2560
  ```
- **Convertir kindle.png en kindle.jpg** (KDP Kindle refuse PNG depuis 2024, JPG/TIFF uniquement) :
  ```
  sips -s format jpeg -s formatOptions 95 covers/kindle.png --out covers/kindle.jpg
  ```
- Lancer pour Paperback : largeur/hauteur lues depuis le calculator (ex `--width 3153 --height 2475` pour 5x8 / 104 p creme).
- Convertir le PNG paperback en PDF (KDP exige un PDF pour la couverture broche) :
  ```
  npx tsx tools/cover-pdf.ts --book <book.md>
  ```
  Cela lit le `paperback.png` capture, recalcule les dimensions exactes (cover_w_in x cover_h_in) depuis le frontmatter, et embarque le PNG dans un PDF dont la MediaBox correspond exactement au calcul KDP.
- Confirmer l'existence des 4 fichiers : `covers/kindle.png`, `covers/kindle.jpg`, `covers/paperback.png`, `covers/paperback.pdf`.

### 8. Refaire l'EPUB avec la couverture Kindle
- Lancer a nouveau : `npx tsx tools/md-to-epub.ts <book.md> --cover <covers/kindle.png>`

### 9. Generer / mettre a jour `kdp.md`
- Si le fichier n'existe pas, creer le squelette ; sinon proposer un diff.
- Le fichier doit contenir :
  - frontmatter (book, language, marketplace, prix, royalty, isbn, BISAC, keywords, age_range, contains_ai)
  - **`kdp_defaults`** (nouveau, pour eviter les questions repetees pendant `/publish-book`) :
    ```yaml
    kdp_defaults:
      kdp_select: true              # Kindle ebook : exclusivite Amazon 90j + KU
      drm: false                    # Kindle ebook : pas de DRM (defaut indie)
      paper_finish: matte           # Paperback : matte | glossy
      ai_tools: [Claude]            # Outils IA pour la disclosure (1-3 noms)
      ai_text_level: certain_heavy  # certain_minimal | certain_heavy | all_minimal | all_heavy
      ai_images_level: aucun
      ai_translations_level: aucun
      kindle_categories:            # 1-2 chemins de categories Kindle (taxonomie ebook)
        - [Entreprise et Bourse, Bourse et Finance, Guides pratiques]
      paperback_categories:         # 1-3 chemins de categories Paperback (taxonomie poche, libelles parfois differents)
        - [Entreprise et Bourse, Bourse et finance, Guides pratiques]
    ```
    - Ces defaults sont reutilises automatiquement par `/publish-book`. L'utilisateur ne sera questionne que sur ce qui n'est pas dans `kdp_defaults`.
    - Si le persona a un fichier `<persona>/PERSONA.md` avec une section `kdp_defaults`, copier ces valeurs comme starter.
  - **`asin_kindle`, `draft_id_kindle`, `draft_id_paperback`** : restent `null` ici, remplis apres une publication via `/publish-book`.
  - **`back_cover_hook`** : la phrase hook validee a l'etape 5bis (sert a re-render la couverture sans redemander).
  - sections markdown :
    - `## Titre (max 200)` + le titre
    - `## Sous-titre (max 200)` + le sous-titre
    - `## Hook 4e de couverture` + le hook valide a l'etape 5bis (reference pour re-render).
    - `## Blurb 4e de couverture` + le blurb sauve dans `blurb.txt` (recopie ici pour archive).
    - `## Description (max 4000)` — version **longue** pour la fiche produit Amazon (≠ blurb physique). Partir du blurb 4e de couverture comme noyau, l'enrichir jusqu'a 400-600 mots : detailler les chapitres clefs, ajouter une preuve sociale, un appel a l'action final. Proposer **3 variantes A/B/C** ; demander a l'utilisateur de choisir une (ou hybride). Garder les 3 dans le fichier en variantes commentees.
    - `## Bullet points auteur`
- Les **7 keywords** :
  - generes a partir du titre + niche du persona + themes recurrents.
  - longue traine privilegiee, pas de mots redondants avec le titre (Amazon les indexe deja).
  - proposer 12 candidats, demander de selectionner 7 via AskUserQuestion (multiSelect).
- Les **categories** :
  - **2 taxonomies separees** : Kindle et Paperback ne sont pas identiques sur KDP. Proposer 4-6 candidats par taxonomie.
  - Format chemin : `[Rubrique top, Rubrique secondaire, Leaf checkbox]`. Le **dernier element doit etre un leaf checkbox**, sinon KDP discarde silencieusement la categorie.

### 10. Recap final
Affiche un tableau recapitulatif :
| Livrable | Chemin | OK |
|---|---|---|
| book.md | … | ✓ |
| book.pdf | … | ✓ |
| book.epub | … | ✓ |
| kindle.html / .png | … | ✓ |
| paperback.html / .png / .pdf | … | ✓ |
| kdp.md | … | ✓ |

Et donne les actions suivantes : "Lancer la web app : `npm run dev:web` pour voir le livre dans le dashboard."

## Regles
- A chaque etape, prefer fail-fast avec un message clair plutot que de continuer sur un livrable casse.
- Toujours confirmer le rendu visuel des couvertures avant la capture PNG : ce sont les seuls livrables non-textuels.
- Ne JAMAIS modifier `book.md` (le contenu) ; seulement le frontmatter peut evoluer (status, estimated_pages, target_word_count).
- Idempotent : si un livrable existe deja, demander avant d'ecraser.
- **Anti-LLM footprints OBLIGATOIRE pour `kdp.md`** : titre, sous-titre, description (les 3 variantes A/B/C), bullet points auteur et keywords doivent respecter `.claude/anti-llm-footprints.md`. Pas de tirets cadratins/demi-cadratins, pas de Title Case en francais (ni dans les titres ni dans les keywords longue traine), pas d'emojis, pas de "il est important de noter", "delve into", "transformateur", "veritable aventure", etc. La description Amazon est lue par des humains ET par des detecteurs IA — elle doit passer pour un texte ecrit par l'auteur.
