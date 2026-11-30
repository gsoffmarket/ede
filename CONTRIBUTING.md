# Contributing

Thanks for helping. Ede is small on purpose; the best contributions keep it that way.

## Set up

```bash
corepack enable
pnpm install
cp apps/web/.env.example apps/web/.env.local   # fill in your Firebase web config
pnpm dev                                        # from apps/web
```

The Firestore rules tests need Java 11 or later for the emulator.

## Before you open a pull request

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm test:rules
pnpm data:check
pnpm build
```

## How we work

- One change per pull request, small enough to review in one sitting. Tests go in the same change as the code they cover.
- Commits are focused, with an imperative subject under 72 characters and a body that says why.
- A change to the prompt, schema or parser of a feature must bump its `version`, because stored measurements are only valid for the version they ran.
- A change to a stored document shape must update `firestore.rules` and its tests in the same pull request.
- Numbers in docs come from real runs, with their sample size and date.

See [docs/architecture.md](docs/architecture.md) for how the pieces fit and which invariants must hold.
