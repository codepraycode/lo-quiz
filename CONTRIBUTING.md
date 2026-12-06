# Contributing

Welcome. Nobody expects you to know everything. Get the project running with the
[README](README.md), then take a task from [Ready now](docs/milestones.md#ready-now).

## Issues

- Work starts from a GitHub Issue. A two-line issue is fine.
- Comment "I'll take this" before you start.

## Branches and commits

- Never push to `main`. Branch from it: `feat/lobby-counts`, `fix/phone-format`.
- [Conventional Commits](https://www.conventionalcommits.org): `feat(console): pause between questions`.
  Types: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`.

## Pull requests

- One issue, one PR. Link it with "Closes #12".
- Run `bun run check` before opening.
- Add a line to [CHANGELOG.md](CHANGELOG.md) under "Unreleased" if someone using or running
  Lo! Quiz would notice the change, and mark the task done in [Milestones](docs/milestones.md).
- Add a screenshot for anything visual (phone width for the player screen).
- PRs are squash-merged, so write the title like a commit message.

## AI assistants

Welcome, and you are responsible for what you submit: read it, run it, be able to explain it.
**No AI attribution anywhere** (commits, PRs, issues, comments, docs). Git hooks (turned on by
`bun run setup`) check commit messages before they are pushed.

## Code style

- 4-space indentation, enforced by Biome and `.editorconfig`. `bun run format` fixes it.
- Tests live in a `__tests__/` folder next to the code they cover.
- Multi-step chores are bash scripts in `scripts/`, run through `bun run`. On Windows, use Git Bash.

## Licence

By contributing you agree that your work is released under the [MIT licence](LICENSE).
