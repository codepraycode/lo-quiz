# Lo! Quiz

A live group quiz for the RCCG YAYA Sunday School. A laptop runs the game on the room's Wi-Fi,
students answer on their phones, and the TV shows the questions and group standings.

## Quick start

About 15 minutes. No Docker needed.

### Before you start

- [Git](https://git-scm.com), [Bun](https://bun.sh) 1.x and [Node.js](https://nodejs.org) (current LTS).
- **Windows:** run every command in **Git Bash**.
- A free [supabase.com](https://supabase.com) account.

### 1. Create your Supabase project

Create a new project on supabase.com. Then switch **off**
**Authentication → Sign In / Providers → Allow new users to sign up**.

> Contributors: use your **own** free project. The team's project holds the real data, and its
> secret key is not shared.

### 2. Get the code

```bash
git clone https://github.com/codepraycode/lo-quiz.git
cd lo-quiz
bun run setup
```

`setup` installs the dependencies and creates `apps/web/.env.local` and `apps/console/.env`.

### 3. Add your keys

Edit `apps/web/.env.local` with the values from your project (**Settings → API Keys**):

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL, `https://<project-ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key |
| `SUPABASE_SECRET_KEY` | Secret key. Never commit it or paste it anywhere public |
| `NEXT_PUBLIC_SITE_URL` | Optional. The public address, only when the site has a custom domain. Used for link previews |

`apps/console/.env` works as it is.

### 4. Create the database and your admin

```bash
bunx supabase login               # opens the browser, once per computer
bun run db:push                   # tables; add --include-seed if you want sample data
bun run admin:create              # asks for email, name and password
```

### 5. Run it

```bash
bun run dev
```

| Open | You should see |
| --- | --- |
| <http://localhost:3000> | The Lo! Quiz home page |
| <http://localhost:3000/admin> | Admin sign-in: use the account from step 4 |
| <http://localhost:5173> | Player screen, saying **Not started yet** |
| <http://localhost:5173/tv> | TV screen, saying **Not started yet** |
| <http://localhost:5173/host> | Game dashboard, asking for the host PIN |
| <http://localhost:4747/health> | `{"ok":true,"app":"lo-quiz"}` |

To try a game, copy the sample exercise to where the console looks for them:

```bash
cp apps/console/sample/sample-exercise.json apps/console/.data/exercises/
```

Then open the dashboard, choose **Set a new PIN**, open a lobby and join from another tab. The
cloud app and its question editor are still being built.

Stop with `Ctrl+C`.

Before opening a pull request, run `bun run check`. Stuck? See
[Troubleshooting](docs/project-setup.md#9-troubleshooting).

## Docs

- [Repository guide](docs/repository-guide.md): start here if you are new
- [Milestones](docs/milestones.md) and [Changelog](CHANGELOG.md)
- [System architecture](docs/system-architecture.md)
- [Technical specification](docs/technical-spec.md)
- [Domain model](docs/domain-model.md)
- [Entity relationship diagram](docs/entity-relationship-diagram.md)
- [Stack decisions](docs/stack-decisions.md)
- [Testing a game by hand](docs/testing-a-game.md): phones, TV and dashboard
- [Privacy and data](docs/privacy-and-data.md): what is collected, the legal pages, and what to check before going live
- [Contributing](CONTRIBUTING.md)

## Licence

[MIT](LICENSE). Church and RCCG names and logos belong to their owners and are not covered by it:
each parish adds its own branding in the admin dashboard.
