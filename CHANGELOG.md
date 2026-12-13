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

### Added

- "Page not found" inside the admin pages: the header and tabs stay, with "All exercises" and "Go back". It also covers an exercise that has been deleted and a mistyped admin address. A browser that mistypes an address on the host laptop gets a small offline page linking to the quiz, host dashboard and TV.

### Fixed

- Results that had reached the cloud could be impossible to find. Their page was only linked from an exercise marked Played or Archived, so a game of an exercise that was Collecting questions (for example, reopened for changes) was stored but invisible. Now the Results tab lists every game received, newest first; an exercise shows its "Results and transcripts" card and a game count whenever it has results; and a file upload links straight to what it received. The upload page also says where Windows keeps the saved file.

## [0.1.6] - 2026-12-09

### Changed

- The host guide, the Download page and the "How to start" file give step-by-step instructions for
  opening Lo! Quiz on a Mac, including the "damaged and can't be opened" message.

## [0.1.5] - 2026-12-09

### Added

- The cloud site tells search engines to skip the admin area, the laptop API and teachers' private
  links (`robots.txt`, `noindex`), lists its public pages in a sitemap, and has an icon for old
  browsers, iPhones and the Android Home Screen.

## [0.1.4] - 2026-12-09

### Added

- The host guide and the "How to start" file say how to stop Lo! Quiz on Windows, Mac and Linux,
  including when there is no window.

## [0.1.3] - 2026-12-09

### Added

- The TV lobby shows a second QR code, "Not in the room? Scan to join online", while online
  joining is on.
- A "Quit Lo! Quiz" button on the host dashboard, for a laptop where the program opened with no
  window (Linux, double-click). It works from the laptop only, between games.

### Changed

- The host guide, the Download page and the "How to start" file explain what to do when Windows
  says Smart App Control blocked the program, and warn that turning it off can't be undone.
- The Devices page shows each laptop as a card with its system's logo and everything it reported,
  and adding a laptop is a card too. Laptops can no longer be renamed.
- Revoking a laptop is now permanent. Its Lo! Quiz opens no game once it has checked in, and the
  computer can't be activated again.

## [0.1.2] - 2026-12-09

### Added

- People outside the room can join: press **Turn on online joining** on the laptop's dashboard, and
  the website offers **Join online** to anyone with the game PIN. Nothing else to install.

### Changed

- The final screen shows every group as a card, in finishing order with its place and score, instead
  of the three-step podium.

### Fixed

- The Wi-Fi joining code now works when the password or network name contains a backslash.

## [0.1.1] - 2026-12-08

### Added

- A wrong web address now shows a "Page not found" page with ways back, instead of a blank error.

### Changed

- The Download page shows the download for the computer you are on, with its logo. The others are
  under "Other computers".
- The host no longer has to type the Wi-Fi name: the laptop fills it in when it can read it. It can
  still be changed.
- If the host types the Wi-Fi password, the TV shows a second code that joins the Wi-Fi.
- Connection bars: students see how well their phone reaches the laptop, and the host dashboard shows
  how well the laptop reaches the internet.

### Removed

- The "Complete the verse" question type. It played exactly like multiple choice, so write such
  questions as multiple choice. Existing ones are changed over for you.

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

