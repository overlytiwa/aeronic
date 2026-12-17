# Aeronic

Aeronic is a landing page for soil-based vertical growing towers designed for Nigerian homes and farms. The site shows how the towers could be used and includes an email waitlist. The towers are still in development.

[View the site](https://aeronic.vercel.app)

## Stack

Next.js App Router, React, TypeScript, and Supabase. The waitlist runs through a Supabase Edge Function, with the [schema](supabase/schema.sql) and [function](supabase/functions/aeronic-waitlist) in this repo.

## Local development

Use Node.js 24 and pnpm.

```sh
pnpm install
pnpm dev:vercel
```

Open [localhost:3000](http://localhost:3000). Run `pnpm build:vercel` for a production build. Vercel uses the settings in [vercel.json](vercel.json).

For a separate deployment, set the public Supabase URL and publishable key in [waitlist-config.ts](lib/waitlist-config.ts) and add the site's origin to the Edge Function's allowlist.
