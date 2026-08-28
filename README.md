# GCP E6(R3) Lookup

A small reference app for ICH E6(R3) — the current international standard for Good Clinical Practice — built around how a working regulatory coordinator actually needs to use it, not the order it appears in the PDF.

<!--
  Add a screenshot here once you've got it running locally:
  ![App screenshot](./screenshot.png)
-->

## Why this exists

ICH E6(R3) (adopted January 2025) is organized as principles + annexes + appendices — logical for a standards body, less useful mid-task when you need "what's the safety reporting rule again?" I built this to sit alongside a GCP training course and turn the guideline into something query-able: organized around six practical work areas, with every entry pointing back to the exact page in the source document rather than restating it from memory.

## What it does

- **Six categories that match real regulatory-coordinator workflow** — Regulatory Role, Submissions, Protocol Amendment, Safety Reporting, Essential Records, Inspection Readiness — instead of ICH's own Principles/Annex 1/Appendices structure.
- **Every entry cites the real section number and PDF page** (e.g. *"Annex 1 §2.7 — p.14"*), linking straight to that page in the official guideline. No guideline text is reproduced — the app paraphrases and points to the source, it doesn't republish it.
- **A "how this connects to actual work" note on every entry** — bridging formal guideline language to concrete regulatory-coordinator tasks (delegation logs, continuing review packets, audit prep) rather than leaving it abstract.
- **Full-text search** across section titles, summaries, and keywords, plus category filtering.
- **Notes render live from local markdown files** — one folder per lesson, one file per subsection, edited in any editor, rendered inline in the app (with a sub-tab menu when a lesson has more than one subsection) via a Vite glob import with zero manual sync step. (Your own notes stay local — see below.)

## Tech

- **React + Vite** — component UI, fast dev server
- **`import.meta.glob`** to pull markdown notes into the app at build time, rendered with `marked`
- Plain CSS with a small custom design system (no component library) — binder-tab navigation and stamped citation badges as the visual through-line, tying the UI to the subject matter (a regulatory binder) rather than a generic dashboard look
- Reference data as a single structured JSON file, easy to extend

## Structure

```
gcp-regulatory-track/
├── docs/
│   └── note-subsection-template.md   ← copy into notes/<lesson>/ to start a new subsection
├── notes/                            ← own separate git repo — not tracked here, see below
│   ├── regulatory-role/
│   │   ├── 01-overview.md
│   │   └── 02-irb-iec-responsibilities.md
│   ├── submissions/
│   ├── protocol-amendment/
│   ├── safety-reporting/
│   ├── essential-records/
│   └── inspection-readiness/
└── app/                              ← the ICH E6(R3) lookup tool (React + Vite)
    └── src/
        └── data/gcpSections.json     ← edit this to add/adjust reference entries
```

## Running it locally

```bash
git clone <this-repo>
cd gcp-regulatory-track/app
npm install
npm run dev
```

Then open the local URL Vite prints (usually `http://localhost:5173`).

## Editor setup

Open the whole project (`gcp-regulatory-track/`) in VS Code for the app code. For the markdown notes specifically, point Typora at `notes/` directly (File → Open Folder) rather than the project root, so its sidebar stays markdown-only instead of showing `node_modules` and app source. Both editors can have the folder open at once — they're just two views of the same files on disk.

## A note on `notes/`

Each lesson gets its own folder (`notes/regulatory-role/`, `notes/submissions/`, etc.), and each folder holds one markdown file per subsection — `01-overview.md`, then `02-...md`, `03-...md` as needed. The app turns these into a sub-tab menu inside that lesson's notes panel, so a long lesson doesn't become one endless scroll.

This repo ships with `notes/_subsection-template.md` (including instructions in an HTML comment at the bottom) as an example of the format, but the actual lesson subsections are gitignored (`notes/*/*.md`) — they're personal study notes from my own run through a GCP course, kept local rather than committed. The app handles missing notes gracefully: a lesson folder with no files just shows "no notes found" instead of erroring. Copy the template into the relevant lesson folder to add your own.

## License

MIT — see [LICENSE](./LICENSE). Note that the underlying ICH E6(R3) guideline itself is © ICH; this project only links to and cites the official document, it doesn't redistribute its text.
