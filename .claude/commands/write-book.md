---
description: Redige un livre complet (book.md) sequentiellement, avec confirmations resserrees et respect strict du nombre de mots
argument-hint: "<persona-slug> [<idea-slug> | --pitch \"...\"]"
allowed-tools: Read, Write, Edit, Bash(ls:*), Bash(mkdir:*), Bash(wc:*), Bash(grep:*), Glob, Grep, AskUserQuestion
---

# /write-book — Redaction sequentielle d'un livre

Tu vas rediger un livre complet en mode **sequentiel, un seul agent**, en gardant le contexte des chapitres precedents pour assurer une coherence stylistique parfaite.

Deux principes non negociables :

1. **Confirmations utilisateur regroupees**. On ne sollicite l'user qu'aux check-points strategiques (idee, fiche technique, plan, intro, mi-parcours, conclusion, finalisation). **Pas de check-in apres chaque chapitre**. Le plan est le contrat ; on execute sans reposer la meme question 12 fois. L'user peut toujours interrompre.

2. **Respect strict du nombre de mots**. La cible mots par chapitre est fixee au plan, derivee de la cible totale. `wc -w` est l'arbitre. Apres chaque chapitre on mesure ; si l'ecart depasse les seuils, on retravaille **immediatement** avant de passer au suivant. Le livre ne peut pas etre finalise tant que le total reel n'est pas dans la fenetre [90% ; 110%] de la cible totale.

## Argument

`$ARGUMENTS` :
- `<persona-slug>` (obligatoire)
- soit `<idea-slug>` (un fichier de `collections/<slug>/ideas/`),
- soit `--pitch "..."` pour un pitch direct.

Si manquant, demander via AskUserQuestion en proposant la liste des ideas existantes.

## Etapes

### 1. Charger le contexte
- Lire `collections/<persona-slug>/PERSONA.md`.
- Si `<idea-slug>` fourni, lire le fichier idee correspondant.
- Sinon prendre le pitch en parametre.
- Lire les livres precedents du persona (titres + premiers paragraphes) pour calibrer le ton.
- **Lire `.claude/anti-llm-footprints.md`** avant la moindre redaction. Obligatoire.

### 2. Fiche technique (check-point 1, AskUserQuestion)
Une seule serie de questions multi-batchees :
- Titre final (avec 2 alternatives proposees).
- Sous-titre.
- **Cible totale de mots** : 25 000 / 32 000 / 40 000 / 50 000.
- **Nombre de chapitres** : 8 / 10 / 12 / 15.
- Structure : 30 jours, 7 secrets, etape par etape, narratif lineaire ?
- Trim size : par defaut **5x8**.
- Paper type : par defaut **bw_cream**.

A partir des reponses, calculer le **contrat de mots** :
- intro : ~1 500 a 2 000 mots
- conclusion : ~1 000 a 1 500 mots
- mots par chapitre cible = (cible totale - 3 000) / nb chapitres

Annoncer ce contrat clairement avant l'etape suivante. Exemple : "Cible 30 000 mots / 12 chapitres : intro 1 800, conclusion 1 200, chapitre cible 2 250 mots."

### 3. Squelette
- `mkdir -p collections/<persona-slug>/books/<book-slug>/`
- Calculer `<book-slug>` a partir du titre (kebab-case sans accents, max 60 chars).
- Ecrire un premier `book.md` avec :
  - frontmatter complet (status: writing, target_word_count = cible totale)
  - h1 = titre
  - sommaire (table des matieres a partir des titres de chapitres choisis)
  - sections chapitres vides en placeholder `[A rediger]`

### 4. Plan detaille (check-point 2)
Pour chaque chapitre, produire :
- objectif pedagogique en 1 phrase
- structure interne (3-5 sections)
- **longueur cible en mots** : par defaut la cible-chapitre du contrat. Ecart possible +/- 15% selon densite (un chapitre tableau-lourd peut etre plus court ; un chapitre narratif plus long).
- exemple/anecdote d'ouverture pressenti
- "to-do" ou recapitulatif de fermeture

**Verification de coherence** : la somme des cibles chapitres + intro + conclusion doit egaler la cible totale (a +/- 200 mots). Si ecart, ajuster avant de presenter le plan.

**Confirmation utilisateur** : afficher le plan complet (avec mots cibles par chapitre explicites) + AskUserQuestion OK / modifications. Iterer jusqu'a OK.

### 5. Introduction (check-point 3)
- Voix du persona obligatoire (relire la section "Style editorial" de PERSONA.md).
- Contenu : promesse du livre, public cible, ce qu'il n'est PAS, plan en quelques lignes, invitation au chapitre 1.
- Cible : 1 500 a 2 000 mots.
- Apres redaction :
  1. Mesurer : `wc -w` sur le fragment introduction.
  2. Si hors cible : retravailler avant validation.
  3. Scanner footprints : `grep -n -- "—\|–"` sur le fragment, doit etre vide (hors plages de chiffres).
  4. Initialiser le fichier `book.md.notes` (cf. etape 6) avec l'entete de suivi mots.
- **Confirmation utilisateur** : ton juste ? OK / refondre.

### 6. Fichier de travail `book.md.notes`
Maintenu tout au long de la redaction. Format :

```
# Suivi mots
- Cible totale : <Y>
- Mots a ce stade : <X>
- Reste a rediger : <Y - X>
- Mots cibles par chapitre restant : <(Y - X) / chapitres restants>

## Chapitre N. <titre>
- resume: ...
- personnages/exemples cites: ...
- chiffres-cles poses (a ne pas contredire): ...
- to-do donne au lecteur: ...
- phrase d'accroche pour suite: ...
- mots reels: <X> / cible <Y> (ecart <Z>%)
```

Ce fichier est temporaire (ignore par git, cf. `.gitignore`).

### 7. Chapitres SEQUENTIELS (PAS de check-in user entre chapitres)

Pour chaque chapitre, dans l'ordre, **sans demander a l'user de valider entre chaque** :

1. **Contexte minimal** rechargé : sections "Style editorial" et "Voix" de PERSONA.md, plan du chapitre, `book.md.notes` complet (cumulatif + resumes precedents), intro (relire 1 fois en debut de redaction du chapitre 1 puis n'y revenir que si necessaire).

2. **Rediger le chapitre** selon le plan, avec la cible mots affichee en tete de la session.

3. **Mesurer** immediatement : `wc -w` sur le fragment redige (extraire avec sed/awk si besoin pour ne compter que ce chapitre).

4. **Verifier ecart vs cible chapitre** :
   - **|ecart| <= 10%** : OK, on continue.
   - **|ecart| > 10%** : retravailler **avant** de passer au suivant.
     - Si trop court : etoffer (ajouter une section, un exercice supplementaire, un tableau, une blockquote, un cas pratique chiffre, des ressources).
     - Si trop long : resserrer (couper les redites, fondre des paragraphes, supprimer une sous-section non essentielle).

5. **Scanner footprints** : `grep -n -- "—\|–"` sur le fragment. Doit etre vide (hors plages de chiffres). Corriger sinon.

6. **Mettre a jour `book.md`** : remplacer le placeholder `[A rediger]` par le texte du chapitre.

7. **Ajouter le resume du chapitre** dans `book.md.notes` (avec mots reels et ecart).

8. **Mettre a jour l'entete "Suivi mots"** de `book.md.notes` :
   - Cumul mots actuel.
   - Reste a rediger.
   - Cible recalculee par chapitre restant (utile si derive).

9. **Detecter la derive cumulee** :
   - Si l'ecart cumule (somme des ecarts vs cibles) depasse +/- 5% du total cible apres 3 chapitres consecutifs, ajuster en consequence les cibles des chapitres restants. Ne pas attendre la finalisation.
   - Si l'ajustement requis est superieur a 1 500 mots a redistribuer, alerter l'user (cas exceptionnel).

> **Pas de question a l'user entre les chapitres**. Le plan est le contrat. L'user peut interrompre a tout moment ; sinon on enchaine.

> Aucun chapitre en parallele. Un seul agent, une seule chaine de pensee, contexte qui s'enrichit.

### 8. Mi-parcours (check-point 4)

**Une seule fois**, apres le chapitre median (par exemple chap 6 sur 12, ou chap 4 sur 8), faire un mini-recap a l'user :
- Total mots a ce stade vs cible attendue (50% du total).
- Liste tres condensee des chapitres ecrits (titre + 1 phrase chacun).
- Question : "Continuer comme prevu / Ajuster le plan / Retravailler un chapitre" via AskUserQuestion.

C'est l'unique check-in entre l'intro et la conclusion. Apres ce point, on enchaine sans re-demander.

### 9. Conclusion (check-point 5)
- Relire mentalement les promesses de l'intro.
- Rediger une conclusion qui boucle, donne un appel a l'action, propose la suite (autres livres du persona).
- Cible : 1 000 a 1 500 mots.
- Mesurer + scanner footprints.
- **Confirmation utilisateur** : OK / retravailler.

### 10. Finalisation (check-point 6, verification dure)

Verifications obligatoires **avant** de passer en `status: ready` :

1. **Total mots** via `wc -w book.md`.
2. **Verification fenetre** : total reel doit etre dans **[90% ; 110%] de la cible totale**.
   - Si total < 90% : NE PAS finaliser. Identifier les chapitres les plus en deficit (plus gros ecart negatif vs leur cible) et les etoffer. Repeter jusqu'a passer le seuil.
   - Si total > 110% : NE PAS finaliser. Identifier les chapitres les plus en surpoids et resserrer.
3. **Footprints** : `grep -n -- "—\|–" book.md` doit etre vide (hors plages de chiffres). Sinon corriger.
4. **Frontmatter** :
   - `status: ready`
   - `target_word_count` = mots reels finaux.
   - `estimated_pages` = `Math.ceil(mots / 250)`.
5. **Supprimer** `book.md.notes`.
6. Afficher un recap final : titre, mots reels, pages estimees, ecart vs cible initiale.
7. Suggerer `/output-book collections/<persona>/books/<slug>/book.md`.

## Regles dures

### Confirmations utilisateur (6 check-points uniquement)
1. Choix idee / pitch (si manquant en argument).
2. Fiche technique (etape 2).
3. Plan detaille avec mots cibles par chapitre (etape 4).
4. Introduction (etape 5).
5. Mi-parcours (etape 8) — un seul check-in pour l'ensemble des chapitres.
6. Conclusion (etape 9) + finalisation (etape 10).

**Interdit** : demander a l'user "Continuer / Retravailler / Pause" apres chaque chapitre. Le plan est le contrat. L'execution est silencieuse sauf pepin.

### Respect du nombre de mots
- Le **contrat de mots** est fixe au plan (etape 4).
- Mesure obligatoire apres chaque chapitre via `wc -w`.
- **Tolerance par chapitre** : +/- 10% de la cible chapitre. Hors tolerance => retravailler immediatement.
- **Tolerance globale finale** : [90% ; 110%] de la cible totale. Hors tolerance => refus de finaliser, retour en redaction.
- Pas de "j'ajusterai a la fin". L'ajustement se fait au fil de l'eau.
- Si tu juges sincerement impossible de tenir sans diluer ou tronquer, signale-le clairement a l'user et propose : (a) ajouter un chapitre, (b) reduire la cible, (c) etoffer avec une section ressource (bibliographie commentee, exercices, cas annexes).

### Sequentiel pur
- Aucune sous-tache parallele. Aucun chapitre en parallele.
- Toujours utiliser le ton et le tutoiement/vouvoiement definis dans `PERSONA.md`.

### Anti-LLM footprints
- Lire `.claude/anti-llm-footprints.md` avant la premiere ligne ecrite.
- Apres chaque chapitre : `grep -n -- "—\|–"` doit etre vide (hors plages de chiffres "p. 12-15").
- Pas de Title Case francais sur les titres de chapitres.
- Pas d'emojis decoratifs.
- Pas de transitions LLM-typiques : "en conclusion", "il est important de noter", "embrasser", "transcender", "plonger dans", "naviguer dans", "demystifier" en chapelet, "veritable aventure", "incontournable", "transformateur" repetes, etc.
