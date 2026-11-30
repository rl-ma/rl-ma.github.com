---
title: Notes on Surface-Stable Fractal Dithering & Markdown Publishing
date: 2026-10-28
summary: How this site pairs a real-time 05:30 Dawn WebGL backdrop with zero-config Markdown publishing on GitHub Pages.
---

This portfolio and journal were built around two quiet priorities: a tactile, print-inspired WebGL scene that never distracts from reading, and a publishing workflow that requires nothing more than committing a Markdown file on GitHub.

## Why Lock the Journal at 05:30 Dawn

The main portfolio moves through four lighting states—from **05:30 Dawn** through **Daylight**, **Dusk**, and **Nocturne**—as you scrub the timeline. For long-form writing, however, steady visual contrast matters most. Locking the blog backdrop to `05:30 Dawn` keeps the rag-paper palette calm and legible while retaining the live dithered ocean and randomized surface ripples in the periphery.

## Writing Directly in Markdown

Every entry in this section lives as a standalone `.md` file inside `src/content/blog/`. During the GitHub Pages build step, Vite reads each file automatically:

- Parses the YAML frontmatter (`title`, `date`, `summary`, `tags`, and optional `draft: true`).
- Estimates reading time automatically from the word count.
- Sorts published entries newest-first and generates shareable URLs.

No database, external CMS, or code edits are required—just add a new `.md` file, commit to `main`, and the site rebuilds automatically.
