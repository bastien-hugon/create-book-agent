---
description: Publication KDP autonome via Chrome MCP — Kindle + Paperback, click final inclus
argument-hint: "<path/to/book.md> [--kindle | --paperback | --both] [--dry-run] [--resume]"
allowed-tools: Read, Edit, Bash(ls:*), Bash(open:*), Bash(find:*), Bash(sips:*), Bash(curl:*), Bash(lsof:*), Bash(magick:*), Bash(convert:*), Bash(npx tsx:*), Glob, AskUserQuestion, mcp__chrome-devtools__navigate_page, mcp__chrome-devtools__list_pages, mcp__chrome-devtools__select_page, mcp__chrome-devtools__new_page, mcp__chrome-devtools__close_page, mcp__chrome-devtools__take_snapshot, mcp__chrome-devtools__take_screenshot, mcp__chrome-devtools__click, mcp__chrome-devtools__fill, mcp__chrome-devtools__fill_form, mcp__chrome-devtools__upload_file, mcp__chrome-devtools__wait_for, mcp__chrome-devtools__evaluate_script, mcp__chrome-devtools__handle_dialog, mcp__chrome-devtools__press_key, mcp__chrome-devtools__hover, mcp__chrome-devtools__type_text, mcp__chrome-devtools__resize_page, mcp__chrome-devtools__list_console_messages
---

# /publish-book — Publication KDP autonome

Tu publies des livres sur KDP de bout en bout via le MCP `chrome-devtools-mcp`. **Tous les clics sont a toi**, y compris les boutons finaux "Publier votre livre Kindle eBook" et "Publier votre livre broche". La confiance a ete acquise sur la robustesse du flow (validation pre-flight stricte, recovery patterns, anti-LLM scan).

**Tu pauses UNIQUEMENT** dans ces cas :
- Pre-flight echoue (titre trop long, fichier manquant, anti-LLM rouge, page count delta > 5)
- KDP affiche une **banniere d'erreur rouge** (validation cote serveur, fichier corrompu, conflit ISBN)
- Login Amazon necessaire (email + password + 2FA dans la session MCP)
- L'utilisateur a passe `--dry-run` (mode revue avant clic Publier final)
- Captcha ou autre dialogue de securite Amazon inattendu

Sinon : tu enchaines tous les "Enregistrer et continuer" + les deux "Publier" finaux, en capturant des screenshots a chaque transition pour la trace visuelle.

## Argument

`$ARGUMENTS` :
- `<path/to/book.md>` (obligatoire)
- `--kindle` | `--paperback` | `--both` (optionnel ; sinon, demander)
- `--dry-run` (optionnel) : tout remplir mais STOP avant les boutons "Publier" finaux. Mode revue pour le premier livre d'un nouveau persona ou apres modification du flow.
- `--resume` (optionnel) : le livre existe deja sur la bookshelf, ouvrir l'edition pour le completer (ne pas creer un nouveau brouillon).

## Pre-flight (tout faire AVANT d'ouvrir Chrome)

Cette section minimise les pauses pendant le flow KDP. Si une de ces conditions echoue, ARRETER et afficher l'erreur — pas de demi-mesure.

### A. Verification des binaires
```bash
curl -sS http://127.0.0.1:9222/json/version
```
Doit retourner du JSON Chrome. Sinon afficher : "Lance Chrome avec `--remote-debugging-port=9222`. Cf README."

### B. Lecture metadata
- `book.md` (frontmatter complet, status `ready` ou `published`)
- `kdp.md` doit exister (sinon suggerer `/output-book` puis abort)
- Optionnel : `<persona>/PERSONA.md` pour les `kdp_defaults` (DRM, finition, AI tool, KDP Select)

### C. Validation **STRICTE** des champs (anticipations apprises)

#### C.1 Title + Subtitle ≤ 200 chars combined
```js
title.length + 2 + subtitle.length ≤ 200  // KDP insere ": " entre eux
```
Si depasse, **trim automatiquement** le sous-titre :
- Strategie 1 : remplacer " : " par ", " (gain 1 char)
- Strategie 2 : couper a la derniere virgule avant `200 - title.length - 2`
- Sauvegarder le nouveau sous-titre dans `kdp.md` avant de continuer.

#### C.2 Cover Kindle au format JPG
```bash
ls covers/kindle.jpg || sips -s format jpeg -s formatOptions 95 covers/kindle.png --out covers/kindle.jpg
```
KDP Kindle refuse PNG depuis 2024. Toujours uploader le JPG.

#### C.3 Cover Paperback au format PDF
```bash
ls covers/paperback.pdf || (echo "ERREUR: paperback.pdf manquant. Lance /output-book pour le regenerer." && exit 1)
```
Le `cover-pdf.ts` doit avoir tourne pendant `/output-book`. Si seul le PNG existe, ABORTER.

#### C.4 Anti-LLM footprints sur kdp.md
```bash
npx tsx tools/check-book.ts <kdp.md> --only=llm
```
Si erreurs `llm.em_dash` / `llm.title_case` / `llm.banned_phrase` HORS commentaires HTML → ARRETER, demander `/check-book --fix`.

Les commentaires HTML `<!-- Variante X -->` sont OK — ils ne sont pas envoyes au formulaire.

#### C.5 Verification page count vs cover paperback
Lire `book.estimated_pages` et `book.kdp_paperback_cover_w_in` (calcule par cover-calculator).
KDP detecte le nb de pages reel a l'upload du PDF — si delta > 5 pages avec `estimated_pages`, **avertir** et proposer `/output-book` pour regenerer la couverture.

### D. Construction du payload de saisie
Construire un objet complet **avant** de toucher KDP. Anticipe les erreurs.

```yaml
# === Communs ===
language: fr
title: <book.title>
subtitle: <book.subtitle>     # deja trimmed C.1
author_first: <prenom>
author_last: <nom>
description_html: <kdp.description, variante A active>
publishing_rights: own_copyright
sexual_content: false
keywords: [...7 max...]
ai_content_text: certain_heavy   # none | certain_minimal | certain_heavy | all_minimal | all_heavy
ai_content_images: aucun
ai_content_translations: aucun
ai_tools: [Claude]               # depuis kdp.md ou persona.kdp_defaults

# === Kindle uniquement ===
kindle_drm: false                 # depuis persona.kdp_defaults.drm
kindle_categories:                # 2 max sur Kindle
  - [Entreprise et Bourse, Bourse et Finance, Guides pratiques]   # leaf checkbox
kindle_marketplace: Amazon.fr
kindle_kdp_select: true           # depuis kdp.md ou question
kindle_price_eur: <kdp.price_eur_kindle>
kindle_royalty: 70                # auto si prix entre 2.99 et 9.99

# === Paperback uniquement ===
paperback_isbn: kdp_free          # ou la valeur fournie
paperback_paper: <book.paper_type>   # bw_white | bw_cream | color_standard | color_premium
paperback_trim: <book.trim_size>     # ex 5x8 → "12,7 x 20,32 cm 5 x 8 po"
paperback_bleed: yes              # notre cover a 0.125"
paperback_finish: matte           # depuis persona.kdp_defaults.finish (matte | glossy)
paperback_categories:             # 1-3 — taxonomie DIFFERENTE de Kindle
  - [Entreprise et Bourse, Bourse et finance, Guides pratiques]   # note la minuscule sur "finance"
paperback_marketplace: Amazon.fr
paperback_price_eur: <kdp.price_eur_paperback>
paperback_publication_date: now   # ou ISO date

# === Fichiers (chemins absolus) ===
manuscript_kindle: <abs path output/book.epub>
manuscript_paperback: <abs path output/book.pdf>
cover_kindle: <abs path covers/kindle.jpg>     # JPG, pas PNG !
cover_paperback: <abs path covers/paperback.pdf>
```

Afficher ce payload comme Markdown table (concis). Une seule confirmation : "Tout OK ? On y va." (oui/non/edit-kdp.md).

Une fois "oui" recu, **plus de pause** jusqu'a la fin sauf erreur KDP rouge ou login. Le mode `--dry-run` change ce comportement (stop avant chaque "Publier" final).

## Etapes

### 1. Connexion Chrome
1. `mcp__chrome-devtools__list_pages` → si un onglet `kdp.amazon.com/.../bookshelf` existe et n'est pas en login, `select_page`.
2. Sinon, `navigate_page` vers `https://kdp.amazon.com/fr_FR/bookshelf` (sur le tab MCP existant ou un nouveau).
3. Si redirige vers `/ap/signin` :
   - **PAUSE unique** : "Logge-toi (email + password + 2FA) dans la fenetre Chrome MCP. Une fois sur la bookshelf, dis 'go'."
   - Apres reprise, `wait_for` "Bibliotheque" + `take_screenshot`.

**Note importante** : le MCP travaille dans son propre contexte browser. Les tabs deja loggués dans Chrome ne sont pas automatiquement utilisables. Si l'utilisateur a deja un cookie sur sa session principale, il peut copier-coller le cookie ou utiliser le profile sharing — sinon prevoir le re-login.

### 2. Recovery patterns (a appliquer partout)

#### 2.1 Snapshot vide / `RootWebArea` seul
Apres certains dialogues, `take_snapshot` retourne juste la racine. Strategy de recovery :
1. `evaluate_script` → `({ url: location.href, ready: document.readyState })`
2. Si la page est OK mais le snapshot est cassé : `evaluate_script` pour interagir directement (querySelector + click/value).
3. Dernier recours : `navigate_page` reload (mais ATTENTION : sur paperback, le reload **efface** papier/trim/bleed/finition — il faut les re-cliquer).

#### 2.2 Save before reload
**Toujours** cliquer "Enregistrer en tant que brouillon" avant tout reload. Les paramettres d'impression du paperback ne sont persistes server-side qu'apres ce save.

#### 2.3 Element non interactif
Si `click`/`fill` echoue avec "did not become interactive" : essayer `evaluate_script` pour forcer le click via `el.click()` directement.

#### 2.4 Upload bloqué pendant traitement
Si `upload_file` retourne "could not accept file directly" : c'est qu'un autre upload est en cours. `wait_for` "Le chargement du manuscrit" ou "Couverture chargée" avant de retry.

### 3. Workflow Kindle eBook

KDP Kindle a 3 onglets : **Details**, **Contenu**, **Tarif**.

#### 3.A. Details Kindle

1. **Ouverture** :
   - `--resume` : trouver le brouillon "ebook Kindle" du livre, click "Poursuivre la configuration" ou "...→ Modifier les details".
   - Sinon : click "+ Creez un nouvel ouvrage" → "Creer un ebook".

2. **Snapshot** + `fill_form` en BATCH (un seul appel, plus efficace) :
   - Titre, Sous-titre, Prenom, Nom

3. **Description** (CKEditor iframe) — utiliser :
   ```js
   CKEDITOR.instances.editor1.setData(html);
   ```
   Le HTML doit etre sanitize (entities pour `é`, `&`, etc.).

4. **Radio buttons** (en parallele si possible) :
   - Droits : "Je détiens les droits d'auteur"
   - Contenu sexuel : "Non"

5. **Marketplace** : `fill` la combobox sur "Amazon.fr".

6. **Mots-cles** : `fill_form` BATCH des 7 textboxes.

7. **Categories** (cliquer "Choisissez des rubriques") :
   - Naviguer dropdown 1 → secondary dropdown(s) jusqu'au niveau **checkbox**.
   - **CRITIQUE** : cocher au moins UNE checkbox au niveau leaf (ex "Guides pratiques"). Les chaines pures de dropdowns sans checkbox finale ne sont **pas enregistrees** comme classement.
   - Pour ajouter une 2e categorie : "Ajouter une autre rubrique" + repeter. Verifier que chaque branche se termine par une checkbox cochee.
   - Click "Enregistrer les categories".

8. **Auto-save** : KDP enregistre les champs au fil de la saisie (`Enregistrement effectue`). Pas besoin de spam Save.

9. Click "Enregistrer et continuer" → onglet Contenu. `take_screenshot` apres transition.

#### 3.B. Contenu Kindle

1. **Section IA** (apparait sur l'onglet Contenu) : click radio "Oui" → 3 dropdowns (Textes/Images/Traductions) + 1-3 textboxes "Quels outils...".
   - Dropdowns via `evaluate_script` avec `aria-labelledby` :
     - Textes : `select` qui contient l'option "Certaines sections, sans modification..."
     - Images : `select` qui contient "Une ou quelques images générées par l'IA..."
     - Traductions : meme schema que Textes
   - Textboxes outils : `input[aria-labelledby="generative-ai-questionnaire-text-tools-prompt"]` — utiliser le **native setter** pour bypasser React :
     ```js
     const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
     setter.call(input, 'Claude');
     input.dispatchEvent(new Event('input', { bubbles: true }));
     ```

2. **DRM** : click radio selon `kindle_drm` (Non par defaut).

3. **Upload manuscrit** : `upload_file` sur le bouton "Telecharger votre manuscrit" → `book.epub`.
   `wait_for` "Le chargement du manuscrit ... a ete effectue" + "Verification du manuscrit terminee".

4. **Cover** : click "Charger une couverture deja en votre possession (fichier JPG/TIFF uniquement)" pour expand. Puis `upload_file` sur "Rechercher" → `kindle.jpg` (PAS PNG).

5. **Confirmation** : si KDP affiche une banniere "Je confirme que mes reponses sont exactes", cocher.

6. Click "Enregistrer et continuer" → onglet Tarif. `take_screenshot`.

#### 3.C. Tarif Kindle

1. **KDP Select** : cocher si `kindle_kdp_select=true`.
2. **Territoires** : "Tous les territoires" deja par defaut.
3. **Royalty** : click radio "70%" (auto-applicable si prix dans la fourchette 2.99-9.99 €/USD).
4. **Prix Amazon.fr** : `fill` avec `kindle_price_eur`. Les autres marketplaces se convertissent automatiquement.
5. `take_screenshot` de la page de revue.
6. **Click "Publier votre ebook Kindle"** (sauf `--dry-run`). `wait_for` la transition vers la bookshelf ou la page de confirmation. `take_screenshot` final.
7. Extraire l'ASIN attribue depuis l'URL ou le DOM, sauvegarder dans `kdp.md` (`asin_kindle`).

### 4. Workflow Paperback

KDP Paperback a 3 onglets : **Informations**, **Contenu**, **Droits et tarification**.

#### 4.A. Informations Paperback

1. **Ouverture** : depuis la bookshelf, cliquer "+ Créer le livre broché" sous le Kindle → la page paperback **pre-remplit** automatiquement titre/sous-titre/auteur/description/keywords depuis le Kindle linked. Si `--resume` ou pas de Kindle, "+ Créer un livre broché" autonome.

2. **A verifier / corriger** :
   - Marketplace : peut etre revenu sur "Amazon.com" → re-fill "Amazon.fr".
   - Categories : taxonomie DIFFERENTE du Kindle (libelles changent : "Bourse et finance" minuscule, etc.). Re-naviguer le dialogue Rubriques.
   - Date de publication : "La date de parution et la date de sortie sont identiques" + "Mettre mon livre en vente dès maintenant" deja par defaut pour un livre neuf.

3. Click "Enregistrer et continuer" → onglet Contenu. `take_screenshot`.

#### 4.B. Contenu Paperback

**Ordre OBLIGATOIRE** (ne pas inverser) :

1. **ISBN** : click "Attribuer un code ISBN" → "Envoyer" dans le dialogue → KDP attribue un ISBN gratuit. **Sans cet ISBN, KDP ne peut pas commencer a traiter le manuscrit ni la couverture.**
   - Sauvegarder l'ISBN dans `kdp.md` (`isbn_paperback: <13-digit>`).

2. **Options d'impression** (4 boutons sequentiels) :
   - Type encre/papier : selon `paperback_paper`.
   - Taille : click "Sélectionner une autre taille" → dialogue → cliquer la taille exacte selon `paperback_trim`.
   - Fond perdu : "Fond perdu (PDF uniquement)" si `paperback_bleed=yes`.
   - Finition : "Mat" ou "Brillant" selon `paperback_finish`.

   **CRITIQUE** : ne jamais reload cette page apres ces selections — elles ne sont persistees server-side qu'apres "Enregistrer et continuer". Si reload force, il faut refaire les 4 clics.

3. **Upload manuscrit** : `upload_file` sur "Telecharger votre manuscrit" → `book.pdf`. KDP convertit ~2-5 min (ne pas attendre, continuer en parallele).

4. **Cover** : click "Charger une couverture depuis votre ordinateur (PDF prêt à imprimer uniquement)" pour expand. Puis upload `paperback.pdf`. **Pas le PNG**.

5. **AI content** : meme pattern que Kindle. Radio Oui + dropdowns + outil "Claude".

6. **Wait** : `wait_for` "Le manuscrit ... a été chargé" + "Couverture chargée" avant de quitter. KDP affiche un message "Merci de fournir un code ISBN..." mais comme on l'a deja fait en step 1, c'est OK.

7. **Verification page count** : extraire le nb de pages detecte par KDP (visible sur la page). Si delta > 5 avec `book.estimated_pages`, ALERTE ROUGE — la couverture peut etre mal calibree.

8. Click "Enregistrer et continuer" → onglet Tarif. `take_screenshot`.

#### 4.C. Droits et tarification Paperback

1. **Territoires** : "Tous les territoires" deja par defaut.
2. **Marketplace** : Amazon.fr (locked depuis Informations).
3. **Royalty** : auto-determinee par tier de prix. Pas de radio. A 14.99 €, c'est 60%.
4. **Prix Amazon.fr** : `fill` avec `paperback_price_eur`. Les ~13 autres marketplaces s'auto-remplissent. Boutons "Baser ce prix sur Amazon.fr" disparaissent une fois Amazon.fr saisi.
5. `take_screenshot` de la page de revue.
6. **Click "Publier votre livre broché"** (sauf `--dry-run`). `wait_for` la transition. `take_screenshot` final.
7. L'ISBN attribue (step 4.B.1) est deja dans `kdp.md`.

### 5. Recap final

- `take_screenshot` de la bookshelf (verification visuelle finale des deux livres).
- Mettre a jour le frontmatter `book.md` :
  - `kdp_drafts: { kindle: <ISO date>, paperback: <ISO date> }`
  - `published_at: <ISO date>` (date de soumission, pas de mise en ligne — Amazon prend 24-72h)
  - `status: published`
- Mettre a jour `kdp.md` :
  - `isbn_paperback: <attribue par KDP>`
  - `asin_kindle: <extrait du DOM bookshelf>`
  - `draft_id_kindle: <hash dans l'URL>`
  - `draft_id_paperback: <hash dans l'URL>`
  - `published_at: <ISO date>`
- Afficher en table :

| Format | Statut KDP | ISBN/ASIN | Prix | Mise en ligne |
|---|---|---|---|---|
| Kindle | "En cours de revision" | ASIN B0… | 6,99 € | sous 24-72h |
| Paperback | "En cours de revision" | ISBN 979… | 14,99 € | sous 24-72h |

Mention finale : "Les deux livres sont soumis pour revue Amazon. Tu recevras un email a chaque mise en ligne. Si Amazon rejette quelque chose (rare), tu seras notifie aussi."

## Regles dures

- **Tous les clics sont autorises**, y compris les boutons "Publier votre livre…" finaux. La confiance a ete acquise sur la robustesse du flow.
- **Pause UNIQUEMENT sur** :
  1. Pre-flight echoue (file/format/length/anti-LLM).
  2. Banniere d'erreur rouge KDP (validation cote serveur).
  3. Login Amazon necessaire.
  4. Captcha / dialogue de securite Amazon inattendu.
  5. Mode `--dry-run` actif (stop avant chaque "Publier" final).
- **Toujours `take_snapshot` avant un `click`/`fill`** : les UIDs changent a chaque navigation.
- **`take_screenshot` apres chaque transition d'onglet** : trace visuelle pour audit a posteriori.
- **Utiliser `handle_dialog`** uniquement pour les dialogues attendus (confirmation upload, attribution ISBN).
- **Idempotent** : si un champ est deja rempli avec la bonne valeur, ne pas reecrire (verifie via `evaluate_script` getValue).
- **Confidentialite** : ne jamais coller mot de passe / 2FA / cookies dans le chat.
- **Sur erreur KDP rouge** : `take_screenshot`, montrer a l'utilisateur, demander quoi faire (retry / skip / abort). Une banniere jaune (info / warning) ne fait pas pauser.
- **Recover plutot que reload** : eviter `navigate_page reload` sur le paperback content (efface les options d'impression). Privilegier `evaluate_script` ou `take_snapshot` repete.

## Notes anti-pattern (NE PAS faire)

1. ❌ Ne pas tenter de "Sciences infirmières" comme classement Kindle si le checkbox final ne match pas le sujet — KDP discarde silencieusement.
2. ❌ Ne pas uploader `kindle.png` sur Kindle — KDP refuse PNG depuis 2024, JPG/TIFF uniquement.
3. ❌ Ne pas reload la page Contenu Paperback apres avoir set papier/trim/bleed/finition — ces choix se reinitialisent.
4. ❌ Ne pas oublier l'ISBN avant les uploads paperback — KDP affiche "Couverture chargée!" mais ne traite pas vraiment tant que l'ISBN n'est pas attribue.
5. ❌ Ne pas chercher des boutons "Baser ce prix sur Amazon.fr" — ils existent avant la saisie du prix Amazon.fr et disparaissent apres.
6. ❌ Ne pas chercher un radio "60% royalty" sur paperback — c'est auto selon le tier de prix.
7. ❌ Ne pas trust le snapshot apres un dialogue qui se ferme — toujours `evaluate_script` en fallback.
