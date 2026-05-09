# Anti-LLM footprints — regle partagee

Quand tu generes du contenu destine a etre publie (corps de livre, titre, sous-titre, blurb 4e de couv, description Amazon, bio Author Central, pitch, mots-cles), tu DOIS eviter les marqueurs typographiques et stylistiques qui trahissent un texte genere par LLM. Cette regle s'applique a `book.md`, `kdp.md`, `PERSONA.md` (bios), titres et pitches dans `ideas/`.

Sources des signaux identifies : tiret cadratin "ChatGPT hyphen", linguistic crutches (Pageshub, Siecle Digital, Compilatio, BDM 2025-2026).

## A bannir (typographie)

1. **Tiret cadratin (—) et demi-cadratin (–) en incise ou en connecteur d'idees.** Reformuler avec virgules, parentheses, deux-points, ou couper la phrase. Le tiret est devenu le marqueur n°1 des textes IA. Exception unique : plages de chiffres ("p. 12-15", "2024-2026").
2. **Title Case en francais.** Un titre francais ne prend une majuscule QUE sur le premier mot, les noms propres et les sigles. Ecrire "Atteindre la liberte financiere quand on est infirmier liberal", PAS "Atteindre La Liberte Financiere Quand On Est Infirmier Liberal".
3. **Emojis et pictogrammes decoratifs** (✨ 🚀 💡 ✅ ➤ ▶ ⭐) dans le corps du texte ou les titres de chapitres.
4. **Symboles ornementaux Markdown** : pas de "===", "~~~", lignes de "—————" pour separer.
5. **Espaces insecables abusifs** ou caracteres unicode rares qui ne servent a rien (apostrophes courbes ok, mais pas "U+2014" injectes partout).

## A bannir (lexique francais)

Transitions et amorces de paragraphe :
- "En conclusion", "Pour conclure", "En definitive", "En somme", "En resume" en cloture systematique
- "De plus", "Par ailleurs", "Qui plus est", "En outre" comme tic
- "Il est important de noter / souligner / preciser que"
- "Il convient de", "Il s'agit de" en remplissage
- "Au-dela de..." en accroche systematique
- "Dans le monde d'aujourd'hui", "A l'heure actuelle", "A notre epoque"

Verbes et metaphores surutilises :
- "Embrasser", "transcender", "explorer ensemble", "plonger dans"
- "Naviguer dans", "se lancer dans", "se plonger dans"
- "Une veritable aventure / un voyage / un parcours / une odyssee" comme image generique
- "Demystifier" (sauf si vraiment central et thematise)

Adjectifs gonfles :
- "Crucial", "fondamental", "puissant", "transformateur", "revolutionnaire", "incontournable", "veritable", "authentique" en chapelet

## A bannir (lexique anglais — utile pour blurbs en EN ou KW)

- "In conclusion", "Furthermore", "Moreover", "Additionally" comme transitions
- "It is important to note that", "It's worth mentioning that"
- "Delve into", "Embark on", "Navigate the", "Unleash", "Unlock the power of"
- "In today's fast-paced world"
- "Tapestry", "landscape" (metaphorique), "realm", "journey" (overused)
- "Robust", "comprehensive", "transformative", "pivotal", "profound"
- "Not only... but also..." en boucle

## A bannir (structure / rythme)

- **Plan rigide intro / 3 points / conclusion** qui boucle systematiquement.
- **Phrases de longueur uniforme.** Varie : mix court/long, "burstiness". Une phrase de 4 mots a cote d'une phrase de 35 mots, c'est tres bien.
- **Listes a puces partout.** Alterner avec de la prose. Une liste se justifie si elle ajoute vraiment a la lisibilite (etapes, comparaison, references).
- **Triples redondantes** type "clair, concis et efficace" / "rigoureux, methodique et structure".
- **Parallelisme rythmique excessif** (toutes les phrases d'un paragraphe en miroir).
- **Phrase de cloture qui resume le paragraphe** qu'on vient de lire — c'est un tic LLM.
- **Hedging neutre** : "On peut dire que", "D'une certaine maniere", "Dans une certaine mesure", "Il y a ceux qui... et ceux qui..." en evitement de prise de position.

## A bannir (Markdown / formatage)

- **Gras systematique** sur les mots-cles. Le gras se merite : 1-2 fois par chapitre maximum, jamais en chapelet.
- **Headers ## ### excessifs** : pas un sous-titre toutes les 3 phrases.
- **Listes numerotees imbriquees** sur 3 niveaux. Si tu vas a 3 niveaux, c'est que ta structure n'est pas claire.

## Ce qui reste autorise

- Le ton, la voix, et la signature stylistique definis dans `PERSONA.md` priment toujours. Si Hugo Montclair est defini avec "phrases courtes en cascade" et "blockquotes pour citations-pivot", on les garde — mais sans em-dash et sans Title Case.
- Citations en blockquote, exercices numerotes, tableaux comparatifs, listes de ressources — tout cela fait partie de la voix-auteur et reste autorise.

## Auto-controle avant validation

Avant de cloturer un livrable (book.md, blurb, description, titre), passe le texte au crible :
- `grep -n -- "—\|–" file` (em-dash et en-dash) → doit etre vide ou justifie (plages de chiffres uniquement).
- Scan visuel des titres et sous-titres : aucun n'est en Title Case francais.
- Aucune des transitions/adjectifs surutilises listes ci-dessus n'apparait plus de 1-2 fois dans le livrable complet.
