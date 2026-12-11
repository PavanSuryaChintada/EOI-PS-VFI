# Welcome Newbie & Community Connect

A prototype web app for the Embassy of India in Sweden challenge at Young InnoHack 2026. It helps newcomers to Sweden with a personalised checklist of verified information (each item shows its source and last-checked date) and with finding, attending and following up on community events. It is built with React, TypeScript and Supabase, in English, Swedish and Hindi. All data is synthetic. It is not endorsed by the Embassy of India.

## Quick start

```sh
npm install
cp .env.example .env      # fill in the values; never commit .env
npm run db:push
npm run db:seed
npm run dev
```

Tests: `npm run test`, `npm run db:test`, `npm run e2e`.

## More

- [HANDOFF.md](HANDOFF.md): how to run, demo accounts, demo script, limitations
- [PROGRESS.md](PROGRESS.md): current phase and workstreams
- [docs/](docs/): build contract, architecture, decisions, data minimisation, what works vs what is planned, and the product pack in `docs/eoi-pack/`
