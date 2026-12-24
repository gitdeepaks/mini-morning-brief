# Mini Morning Brief

## Decisions

- `DESIGN.md` decides behaviour. If something there is unclear or looks wrong, ask instead of choosing silently.
- Use the terms in `GLOSSARY.md`. The reasons behind the main decisions are in `docs/adr/`.

## Code

- TypeScript strict. No `any`, no non-null `!`, no casts to silence errors.
- Validate everything that comes from outside (requests, environment variables, API responses) with Zod.
- The brief engine stays pure: no database, clock, network or environment access.
- Small functions, one job each, with clear names. Comment only when the reason isn't obvious. No code for features we don't have yet.
- Check current official docs before using an API of Express, Prisma 7, Next.js or Vercel. Don't rely on memory.

## Secrets

- Never read, print or commit `.env` files or secrets. The owner sets every hosted secret.

## Workflow

- Before saying something is done, run `npm run typecheck`, `npm run lint`, `npm run test` and `npm run build`, and show the results.
- One PR per task, on its own branch, only what the task asks for. Under about 400 changed lines without the lockfile and generated files. If it will be more, propose a split first.
- Conventional Commits. Never push to main, merge or deploy unless the owner asks for it in that message.
- When the owner says "open the PR", push the branch and use `gh pr create`: what changed, why, and the evidence that it works.
