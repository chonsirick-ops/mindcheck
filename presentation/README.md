# MindCheck — Presentation (Slidev)

A modern slide deck built from the MindCheck `SPEC.md` and the shipped app.
It covers: **the problem → the need statement → how we solve it → the result**,
plus architecture, clinical integrity, safety, and ESG.

## Run it

```bash
cd team-app/presentation
npm install        # first time only (downloads Slidev + the seriph theme)
npm run dev        # opens http://localhost:3030
```

- **Present:** press `f` for fullscreen, arrow keys / `space` to navigate, `o` for slide overview.
- **Presenter mode / notes:** open `http://localhost:3030/presenter`.

## Export

```bash
# PDF (needs Chromium via Playwright the first time)
npm i -D playwright-chromium
npm run export        # -> slides-export.pdf

# Static site (host anywhere)
npm run build         # -> dist/
```

## Files

- `slides.md` — the deck (Markdown + Slidev components + Mermaid diagrams).
- `public/milo-logo.png` — cover/closing artwork (copied from the app).
- `package.json` — Slidev scripts and theme.

## Notes

- Theme: **seriph** (elegant serif). To use the always-bundled default theme
  instead, change the first line of `slides.md` to `theme: default`.
- Diagrams use Slidev's built-in **Mermaid** support — no extra setup.
- No real statistics are asserted; framing follows the SPEC's qualitative
  problem statement.
