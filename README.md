# Lo! Quiz

A live group quiz for the RCCG YAYA Sunday School. A laptop runs the game on the room's Wi-Fi,
students answer on their phones, and the TV shows the questions and group standings.

## Quick start

You need [Bun](https://bun.sh) 1.x, Node.js (LTS) and a Supabase project for development.

```bash
bun run setup            # install, create env files
# fill in apps/web/.env.local with your development project's keys
bunx supabase login
bun run db:push
bun run admin:create
bun run dev
```

Full instructions and troubleshooting: [Project setup](docs/project-setup.md).

## Docs

- [System architecture](docs/system-architecture.md)
- [Technical specification](docs/technical-spec.md)
- [Domain model](docs/domain-model.md)
- [Entity relationship diagram](docs/entity-relationship-diagram.md)
- [Stack decisions](docs/stack-decisions.md)
- [Contributing](CONTRIBUTING.md)

## Licence

[MIT](LICENSE). Church and RCCG names and logos belong to their owners and are not covered by it:
each parish adds its own branding in the admin dashboard.
