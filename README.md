# Personal website of Syrym Kamashev

A static, three-language (English, Russian, Kazakh) personal website for a KBTU Information Systems student.
Built for Software Engineering TSIS #01 ("Vibe-Coded Personal Website") with a documented AI-assisted workflow.

- **Vibe coding platform:** Bolt.new (free tokens only). Review and test assistance: Claude (Anthropic). See `ai/` and `docs/`.
- **Hosting:** InfinityFree free hosting and a free `freedev.app` subdomain (no purchased host or domain).
- **Status:** work in progress. The documents in `docs/` are written before the code; the site itself is added after the first Bolt run.

## Repository map

| Path | Purpose |
|---|---|
| `docs/01-requirements.md` | T1: requirements, user stories, acceptance criteria, backlog |
| `docs/02-content-privacy.md` | T2: content inventory, public/private/omitted table, ethics risks |
| `docs/03-design.md` | T3: sitemap, architecture, language switching, design decisions |
| `docs/diagrams/` | Editable Mermaid sources (`.mmd`) and rendered PNGs |
| `docs/wireframes/` | Low-fidelity desktop and mobile wireframes (SVG + PNG) |
| `docs/checkpoints.md` | Log of the five self-review checkpoints and what changed after each |
| `ai/` | Exact prompts and complete AI responses (evidence for the AI workflow) |
| `AGENTS.md` | Instructions for AI coding agents: scope, commands, conventions, acceptance criteria |

## Commands

### Build and run

Node.js 20+ is required; there are no npm dependencies.

```sh
npm run build        # generate site/ from content/ + templates/
npm run check:i18n   # verify key parity across the three content files
npm start            # serve site/ locally on http://localhost:8080
```

Output is written to `site/`: `index.html` (language chooser), `404.html`, `en/`, `ru/`, `kk/` (8 pages each), `sitemap.xml`, `assets/` and `.htaccess`. To publish, upload the **contents** of `site/` to InfinityFree `htdocs`.

## License

Code: MIT (see `LICENSE`). Written content and photographs: all rights reserved by the author unless stated otherwise.
