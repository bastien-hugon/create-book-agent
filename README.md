# Create Book Agent

Pipeline Claude Code pour industrialiser la production de livres Amazon KDP (poche + Kindle), avec une web app locale read-only pour monitorer le catalogue.

## Quickstart

```bash
# Dependances Node
npm install

# Dependances binaires
brew install pandoc            # required for PDF/EPUB rendering
npm run playwright:install     # downloads Chromium for HTML -> PNG / PDF

# Verifier l'environnement
npm run doctor

# Lancer la web app de monitoring
npm run dev:web
```

## Pipeline

```
/persona  ->  /ideation  ->  /write-book  ->  /output-book
   |             |                |                |
PERSONA.md   ideas/*.md       book.md         book.pdf + book.epub
                                              + covers PNG
                                              + kdp.md (description, keywords...)
```

Les commandes Claude Code sont definies dans [.claude/commands](.claude/commands). Lance-les depuis le repo dans Claude Code :

| Commande | Role |
|---|---|
| `/persona [name]` | Cree un nouvel auteur dans `collections/<slug>/PERSONA.md` |
| `/ideation [persona-slug] [n]` | Genere N idees de livres pour ce persona |
| `/write-book [persona-slug] [idea-slug]` | Redige un livre complet (`book.md`) sequentiellement |
| `/output-book [path/to/book.md]` | Produit PDF interieur, EPUB Kindle, couvertures PNG, metadonnees KDP |
| `/check-book [path/to/book.md]` | Linter qualite : sommaire vs chapitres, footprints LLM, accents FR manquants, double espaces, etc. |
| `/publish-book [path/to/book.md]` | Assistant de publication KDP via Chrome MCP : pre-remplit les formulaires, l'humain valide chaque page et clique "Publier" |

## Publication KDP (optionnel)

`/publish-book` automatise la **saisie** des metadonnees dans Amazon KDP via le MCP [chrome-devtools-mcp](https://github.com/ChromeDevTools/chrome-devtools-mcp). Il ne **publie jamais** : tous les boutons "Save & Continue" et "Publish" sont laisses a l'humain. Les CAPTCHA et 2FA sont geres manuellement.

### Setup une fois

1. **Lancer Chrome avec le remote-debugging-port** (sinon le MCP demarre une instance vierge sans tes cookies/login KDP) :
   ```bash
   /Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome \
     --remote-debugging-port=9222 \
     --user-data-dir="$HOME/Library/Application Support/Google/Chrome"
   ```
   (Chrome 144+ : alternative via `chrome://inspect/#remote-debugging`.)

2. **Enregistrer le MCP dans Claude Code** :
   ```bash
   claude mcp add chrome-devtools --scope user -- \
     npx chrome-devtools-mcp@latest --browser-url=http://127.0.0.1:9222
   ```

3. Verifier dans Claude Code : `claude mcp list` doit afficher `chrome-devtools`.

### Garde-fous integres

- Le command **ne clique jamais** "Publier" final. Il s'arrete sur la page de revue.
- Avant chaque action critique, il prend un screenshot + demande confirmation.
- Il s'attend a ce que tu sois deja **logue dans KDP** (login + 2FA gerees manuellement).
- Si Amazon affiche un CAPTCHA, le command pause et te laisse le resoudre.

## Source de verite

Pour chaque livre, **`book.md` est la seule source de verite**. PDF, EPUB et couvertures sont regenerables.

## Web app

```bash
npm run dev:web    # http://localhost:5173
```

Read-only. F5 pour rafraichir apres une modif locale. Affiche par livre la metadata KDP prete a copier-coller dans Amazon KDP, les previews de couverture et les liens vers les fichiers generes.

## Documentation

- [PLAN.md](PLAN.md) — design complet du repo et des commandes
- KDP cover calculator : <https://kdp.amazon.com/fr_FR/cover-calculator>
