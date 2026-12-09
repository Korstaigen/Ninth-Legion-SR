# Ninth Legion – Loot Priorities

Loot priority and hard reserve manager for the Ninth Legion guild (WoW Forever).
Next.js + Supabase (Discord login).

## Run locally

```bash
pnpm install
cp .env.example .env.local   # fill in your Supabase keys
pnpm dev
```

## Where to edit things

- `src/lib/config.ts` – raid list, slots, classes, loot rules text, guild name
- `src/app/globals.css` – colour palette and shared component styles
- `src/components/Logo.tsx` + `public/ninth-legion-logo.svg` + `src/app/icon.svg` – logo
