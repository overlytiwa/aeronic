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

Install dependencies using the Sites dependency helper, or the project package manager. Run `pnpm dev` in a supported local environment, `pnpm build` for a production build, and `pnpm exec tsc --noEmit --incremental false` for TypeScript checks.

The source schema is in `supabase/schema.sql`. Its migration was applied to the hosted database as `create_aeronic_waitlist`. The Edge Function source and deployment configuration are under `supabase/`.

For another deployment, update the public endpoint configuration and the Edge Function's allowed origins. The function performs its own publishable-key validation because modern publishable keys are not JWTs. Keep database service/secret credentials in the Edge Function environment. Do not expose them in React.

## Hosting

The Site identity is retained in `.openai/hosting.json`. This initial version uses owner-private access. Public sharing can be enabled separately when the owner requests it.

## Assets

The two tower concept images were supplied by the user. They are AI-generated illustrations, not product or installation photography. Fonts are self-hosted from Google Fonts.
