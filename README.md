# NetlistLab

**Where Hardware, Software & AI Builders Showcase Real Work.**

NetlistLab is a multi-user project showcase platform built around the **Universal Project Engine** — enabling students, engineers, and developers to publish, document, and discover electronics, Arduino/ESP32/Raspberry Pi builds, robotics, full-stack websites, and AI-assisted projects.

## Key Features
- **Universal Project Engine (`src/config/project-engine.ts`)**: Centralized 6-block schema system (`key_value_specs`, `structured_table` with auto-summed BOM, `embed_viewer` with Desktop/Mobile/Simulator toggles, `file_vault`, `accordion_list`, and `timeline_log`).
- **Discovery & Global `Ctrl+K` Search**: Featured & Trending Builds, Curated Collections, Active Build Challenges, and multi-facet `/explore` filtering.
- **Credibility-Focused Profiles**: Auto-generated skill & stack breakdown from published projects, Co-Builder credits, and availability badges.
- **Light / Pure Dark (`zinc-950`) / System Theme**: Consistent neutral design tokens across all pages.

## Development

```bash
npm install
npm run dev
```

## Verification

```bash
npm test
npm run typecheck
npm run lint
npm run build
```
