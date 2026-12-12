# ChopWell

A free Nigerian cookbook app: 97 recipes from the *All Nigerian Recipes Cookbook* by Flo Madubike, a personal daily breakfast, lunch and dinner menu, and meal ideas built from what's already in your kitchen.

Everything runs on the device — no account, no sign-in. Built with TanStack Start and connected to Lovable.

## Features

- **Today** — a daily menu that's different on every phone, with Shuffle, and picks that learn from what you cook and rate
- **Recipes** — search, meal-time, category and diet filters (no beef, no fish, meat-free, vegetarian, no frying, kid-friendly, under 45 min)
- **Recipe pages** — portion scaling, ingredient checklist, "I cooked this", star ratings, private notes, links to the ingredient guide
- **Cook mode** — full-screen steps, screen kept awake, step timers, hands-free voice commands and read-aloud
- **My kitchen** — save what you have at home and see what you can cook now; optional *Ask the chef* (uses Lovable AI)
- **Meal planner** — plan the week, auto-fill, one shopping list for the week, night-before prep reminders as calendar alarms
- **Party mode** — scale a whole menu for a crowd with one combined shopping list
- **Ingredient guide** — what ugu, ogbono, iru and others are, with substitutes abroad
- **Installable PWA** — works offline, light/dark mode, English, Pidgin, Yorùbá, Igbo and Hausa interface
- **Backup & restore** — move your data to a new phone with a small file

## Development

```bash
bun install
bun run dev      # local dev server
bun run test     # unit tests
bun run build    # production build
```

Recipe data lives in `src/data/recipes.json`; recipe photos in `public/recipes/`.
