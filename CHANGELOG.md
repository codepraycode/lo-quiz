# Changelog

All notable changes to Lo! Quiz are recorded here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org). Plans live in [Milestones](docs/milestones.md); this
file records only what has changed.

<!--
How to keep this file:
- Add your line under "Unreleased" in the same pull request as the change.
- Headings, in this order: Added, Changed, Deprecated, Removed, Fixed, Security.
- Write for someone using or running Lo! Quiz, not a copy of the commit message.
- No entry needed for tests, refactors or chores nobody would notice.
- Releasing: rename "Unreleased" to "[x.y.z] - YYYY-MM-DD", add a new empty "Unreleased",
  then tag vx.y.z. The release notes are taken from that section.
-->

## [Unreleased]

## [0.1.0] - 2026-12-08

The first release of Lo! Quiz, a live group quiz for Sunday School. A laptop runs the game on the
room's Wi-Fi, students answer on their phones, and the TV shows the questions and group standings.

This is an early release: it has not yet been tried in a full hall or on older phones. The program
is not signed, so Windows and macOS warn you the first time you open it. The
[host guide](https://loquiz-web.vercel.app/guide) explains what to click.

### Added

**Playing a game**

- Students join by scanning a QR code or typing a game PIN, with their name and Nigerian phone
  number, then answer and see their own result and their group's place.
- Groups share the score, so the TV and the host dashboard only ever show group results.
- The TV shows the lobby, each question with its countdown, answer counts, group standings and a
  final podium, with optional sounds.
- The host chooses the settings, moves or removes people, and starts, pauses, skips and ends the
  game, from the laptop or a phone.
- A game needs no internet. A phone that drops off the Wi-Fi comes back as the same student, and a
  game interrupted by a restart comes back paused.

**Preparing questions**

- Admins build exercises on the web dashboard: questions with pictures and a TV preview, review,
  ordering and marking ready.
- Teachers can send in questions from a link, without an account. An admin approves them.
- Bible passages are recognised and shown tidily.

**Laptops and results**

- Download the console for Windows, Mac or Linux from the dashboard, activate it with a one-time
  code, and download exercises before the game. The dashboard warns if the laptop is not ready.
- Results go to the cloud when there is internet, or can be saved as a file for an admin to upload.
- Admins get group results, reports, and PDF and CSV transcripts.

**Privacy**

- Lo! Quiz is for people aged 18 and over. Students, teachers and hosts agree to the terms before
  they take part.
- The laptop deletes names and phone numbers once the cloud has the results, and admins can delete
  a game's results from the cloud.

