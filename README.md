# Aeronic

A single-page React and TypeScript website introducing soil-based vertical growing towers to Nigeria. Built with the Sites Vinext starter (React 19), Vite and custom responsive CSS.

## Website

- Forest-green and warm off-white design, with locally hosted DM Sans and DM Serif Display fonts.
- Both supplied AI concept images, optimised to responsive WebP sizes and explicitly labelled.
- Home/farm scenario tabs with keyboard controls and an email waitlist.
- Copy clearly explains that the towers use soil in stacked planting pockets. No invented launch date, pricing, yields, customers or space-saving percentages.
- Product availability is clearly marked as in development and not for sale.

## Backend

Supabase project: ClipBridge (`kixlgmjmopjekmzkdyfa`), organization Overly. Creating a separate Aeronic project was blocked by the account's two-active-free-project limit. Existing ClipBridge functionality is unchanged.

Aeronic owns only these newly added objects:

- `public.aeronic_waitlist`: normalized unique email, signup and consent timestamps, consent version, SHA-256 hash of a removal token.
- `public.aeronic_waitlist_limits`: database-backed request counters, expired entries cleaned on subsequent requests.
- `public.aeronic_waitlist_action`: atomic service-only database function.
- `aeronic-waitlist`: Supabase Edge Function accepting join/remove actions.

The database enables RLS and denies anonymous and authenticated clients direct table or RPC access. The Edge Function validates the project publishable key, request size, email, consent, honeypot and minimum form time. Basic limits are 12 requests per network/action per 15 minutes and 300 requests per action per hour globally. Network identity is a one-way keyed hash; IP-based limiting is best effort, not a substitute for a CAPTCHA at higher traffic volumes.

A signup returns a 256-bit private removal token once. Only its SHA-256 hash is stored. The site displays a private removal URL that must be confirmed before deleting the email. Duplicate signups preserve the original token. The endpoint never exposes the list of subscribers. Email delivery and double opt-in are not configured; no email is automatically sent.

Only the public Supabase URL and publishable key appear in `lib/waitlist-config.ts`. Database service credentials are read from Supabase's server runtime, never from the browser or repository.

## Development

Install dependencies using the Sites dependency helper, or the project package manager. For Sites hosting, run `pnpm dev` in a supported local environment and `pnpm build` for a production build. For standard Next.js and Vercel, run `pnpm dev:vercel`, `pnpm build:vercel`, and `pnpm start:vercel`. Run `pnpm exec tsc --noEmit --incremental false` for TypeScript checks.

The source schema is in `supabase/schema.sql`. Its migration was applied to the hosted database as `create_aeronic_waitlist`. The Edge Function source and deployment configuration are under `supabase/`.

For another deployment, update the public endpoint configuration and the Edge Function's allowed origins. The function performs its own publishable-key validation because modern publishable keys are not JWTs. Keep database service/secret credentials in the Edge Function environment. Do not expose them in React.

## Vercel deployment

Production URL: `https://aeronic.overly.cc`.

This repository supports two build targets. `pnpm build` is the original Sites/Vinext build and writes `dist/`. Vercel must run `npm run build:vercel`, which runs native Next.js and writes `.next/`, including `routes-manifest.json`.

The checked-in `vercel.json` sets the Next.js framework preset, build command and output directory. Deploy the directory containing `package.json` and `vercel.json`. Keep the lockfile and use the detected pnpm installer. If the Vercel dashboard has old overrides, set these values:

| Setting | Value |
| --- | --- |
| Framework Preset | Next.js |
| Build Command | `npm run build:vercel` |
| Output Directory | `.next` |
| Install Command | Default (pnpm from the lockfile) |
| Node.js Version | 22.x or 24.x |

Next.js uses `tsconfig.vercel.json` to type-check the application separately from the optional Sites/Vite build tooling. Keep both `tsconfig.json` and `tsconfig.vercel.json` in your repository. The Vercel build does not require the hidden `.openai/hosting.json` file. Standalone application type checks can use `pnpm exec tsc --noEmit --project tsconfig.vercel.json`.

Add `aeronic.overly.cc` under the existing Vercel project's Domains settings, then use the DNS values Vercel provides for that exact domain. The source sets the canonical and social-sharing URLs to this domain. The Supabase Edge Function allowlist includes this origin and the original Sites URL. Redeploy the function if setting it up in another Supabase project.

## Sites hosting

The Site identity is retained in `.openai/hosting.json`. This initial version uses owner-private access. Public sharing can be enabled separately when the owner requests it.

## Assets

The two tower concept images were supplied by the user. They are AI-generated illustrations, not product or installation photography. Fonts are self-hosted from Google Fonts.
