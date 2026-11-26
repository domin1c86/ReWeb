# Repository Guidelines

## Project structure

ReWeb is a TypeScript userscript that reformats search results across six engines. Start in `src/main.ts` to trace how features activate on a results page. Put engine-specific selectors and result detection in `src/engines/`, following the `EngineAdapter` contract in `base.ts`. Keep shared behavior such as pagination, blocking, and layout in `src/features/`.

The settings panel, floating trigger, and panel styles live in `src/ui/`. Configuration defaults and persistence live in `src/storage/`, with shared configuration types in `src/types/config.ts`. The Vite plugin in `scripts/` generates userscript metadata.

## Development commands

- `pnpm install` installs dependencies from the pnpm lockfile.
- `pnpm dev` watches source files and rebuilds the userscript on changes.
- `pnpm build` writes the installable `dist/reweb-search-layout.user.js` and its metadata. Load the script in Tampermonkey or Violentmonkey and open a supported search results page.
- `pnpm typecheck` checks source, tests, and build configuration against strict TypeScript rules.

## Coding style

Use two-space indentation, single quotes, semicolons, and type-only imports where appropriate. Use camelCase for functions and feature filenames such as `autoPager.ts`, PascalCase for classes and interfaces, and uppercase snake case for module constants. Follow nearby code for formatting. The project has no configured lint or format script.

## Testing

Vitest runs `tests/**/*.test.ts` in jsdom. Name tests after the module they cover. For pagination changes, start with `pnpm exec vitest run tests/autoPager.test.ts` and include tests for directly affected callers. Cover new behavior and pass scoped checks before committing. Use `pnpm test:watch` during iteration. Run `pnpm test` for broad or high-risk changes, cross-module failures, or release preparation, and report the result.

For visible changes, inspect the rendered results page or settings panel in each affected state.

## Commits and pull requests

Commit each verified change separately. Use `completed:` for features or modifications and `fixed:` for bug fixes, in that order. Omit empty sections and tab-indent each bullet. End with `time: MM-DD HH:mm` in Singapore time (UTC+8). Include no trailers. Ask before pushing.

In a pull request, describe the behavior change, name the affected engines, and list verification commands. Link a related issue when available and include screenshots for visible changes.
