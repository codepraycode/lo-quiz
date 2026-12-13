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

- A proper "page not found" (404) page. On the website it keeps the Lo! Quiz look and offers the home page, joining a quiz, host sign in and the legal links. Inside the admin pages it keeps the header and tabs, with "All exercises" and "Go back", and covers a deleted exercise or a mistyped admin address. The host laptop's own address (for example a mistyped one on the phone) shows a small offline page with links to the quiz, host dashboard and TV.
- Lo! Quiz is for people aged 18 and over. Students, before they can join a game, and teachers, before they can send a question, must tick "I am 18 years old or older", as well as the agreement. The privacy, terms and student pages now say under 18s should not take part (replacing the earlier parent-or-guardian route).
- Admins can delete a played game's results from the cloud (exercise → Results → "Delete this game's results"). Every name, phone number, answer and score of that game is erased, and its transcripts and reports go with it. This answers a student's or parent's request to delete.
- Bible passages are recognised wherever they are typed or shown: `1 cor 13:4-7`, `Ps 23` or `Jn 3:16` appear as a gold book chip with the tidy name (1 Corinthians 13:4–7, Psalm 23, John 3:16) on the TV lobby, the teachers' page and the admin pages, memory verses are set as quotations, and the forms show what was recognised as you type. What was typed is saved as it is.
- Students now tick an agreement on their phone before they can join a game. It says, in plain words, how their name and number are used and who sees what.
- Legal pages: a privacy policy, a plain-words version for students and parents, terms of use, and a cookies and browser storage page, linked from the home page, the join page and the admin sign-in. The teachers' form carries a short notice.
- Link previews: sharing the Lo! Quiz address in WhatsApp, Facebook, X, Slack or Telegram shows the title, a short description and a 1200 × 630 picture with the RCCG and YAYA logos. Set `NEXT_PUBLIC_SITE_URL` if the site gets a custom domain.
- Game PIN: when a quiz is on in the cloud, the TV and the host dashboard show a six-digit PIN, and students can type it on the Lo! Quiz home page to find their room's quiz.
- A real home page, with a game PIN box, how it works, and the quizzes that are live.
- Project foundations: console, game screens, cloud app and shared rules in one repository.
- Shared rules for Nigerian phone numbers, full names, group scoring, rounding and dense ranking.
- Console program that serves the game screens, answers `/health` and checks the protocol version.
- Placeholder player, TV and host screens, and a cloud home page.
- Database schema with row level security, private storage buckets and sample data.
- `bun run admin:create` to make a dashboard admin.
- Single-file console builds for Windows, macOS and Linux, with a "How to start" guide.
- Setup, development and database scripts; CI and release workflows.
- Git hooks that keep AI attribution out of commit messages.
- Team documents, a repository guide, milestones and this changelog.
- MIT licence, with third-party notices in release downloads.
- The console can run a game from an exercise file in its `exercises` folder, with the host
  controls behind a PIN set on the laptop. It saves the game as it goes and brings it back paused
  after a restart.
- Player screens: join with a name and phone number, choose a group, answer, and see your result
  and your group's place.
- A phone that drops off the Wi-Fi shows "Reconnecting…", comes back as the same student and sends
  an answer that didn't get through, if the question is still open.
- TV screens: a lobby with a QR code to join, the question and countdown, answer counts with
  group standings, and a final podium.
- Game dashboard for the host: choose an exercise, change the settings, move or remove people, and
  start, pause, skip and end the game. It works on the laptop or a phone.
- Admins can sign in to the cloud dashboard at `/admin` with an email and password. Its pages are
  closed to everyone else.
- Admins can list, create and edit exercises on the dashboard: title, date, lesson details and group limits.
- Admins can write and edit an exercise's questions, with a preview of how the TV will show each one.
  Images can't be added yet.
- Admins can approve, reject and send back questions, drag them into playing order, and mark an
  exercise ready.
- Laptops can be activated: an admin makes a one-time code on the new Devices page, and the host
  types it on the game dashboard. Admins can see, rename and revoke laptops.
- The downloaded console connects to the hosted Lo! Quiz dashboard without any set-up.
- An activated laptop checks with the cloud at start. The dashboard says if it has been revoked,
  needs an update or hasn't been confirmed for 7 days. Exercise files still play.
- Exercises marked ready can be downloaded on the host dashboard and played without the internet.
  The dashboard says when one has changed since it was downloaded.
- Results of a game from a downloaded exercise are sent to the cloud when it ends, and kept and
  retried while there is no internet. The host can save them as a file for an admin to upload.
- The laptop deletes its copy of a game's names and phone numbers once the cloud has the results.
  **Delete old games**, on the dashboard opened on the laptop, clears the games that will never be
  sent, such as practice games.
- The TV animates the results after each question, and can tick through the last seconds of a
  countdown and chime at the reveal. Sounds are off until the host turns them on.
- The TV shows Lo! Quiz with the RCCG and YAYA logos before the game, in the lobby and with the
  final results.
- Admins set the church name on a new **Church** page. Exercises can't be marked ready until it is
  set.
- Admins can add, change and remove a question's picture in the question editor. Large photos are
  made smaller before they are uploaded.
- Admins can open an exercise for teachers' questions, copy or replace its link and set a cut-off.
- Teachers can send in questions from the link, with a picture, without an account. Their
  questions wait for an admin to approve them.
- A half-written question is kept if the page is closed, and teachers can edit their own questions
  from the same browser until an admin reviews them.
- Submission links are limited: 50 questions per teacher, and a brake on how fast questions and
  pictures arrive.
- Admins can see an exercise's group results and download its general transcript as a PDF or CSV,
  and each student's own transcript as a PDF.
- A public join page (`/join`) shows a live quiz, its Wi-Fi name and a Join button. Activated
  laptops report to it between questions.
- The game dashboard warns before a game if the laptop is low on disk space or memory, or isn't on
  a network. If another program has the console's port, it now starts on the next free one and
  says so, instead of refusing to start. It still refuses if Lo! Quiz is already running.
- Reports for each game on the cloud: participation, group results, most-missed questions and
  performance by category, on one page with a CSV download for each.

### Changed

- Admin exercise page, tidied for phones and made quicker: less empty space at the sides; the question list is compact, with a short strip for each question's place in the order, and Approve, Reject, Send back, Edit and Reconsider are now icon buttons (hover or long-press to see the name); each question shows its type, Bible reference and answers, with the right one marked.
- Dates are easier to set. The exercise date shows a calendar, says the date in words (Sunday, 13 December 2026) and has one-tap Today and the next Sundays. The teachers' cut-off has quick picks (eve of the quiz at 6 pm, 24 hours, 3 days, a week), says in words when teachers can no longer send questions, and the link settings fold away until needed.
- Admin exercises now look like things to open: each is a card with its title, date and a coloured status tag (draft, collecting, ready, played, archived), lifts under the pointer, and ends in an arrow that lights up.
- Text boxes across the admin pages are softer and clearer: a raised white box, a blue glow when you click in, a red one when something is wrong, and a greyed look when switched off.
- Home page: the "Why Lo! Quiz" section now reads "Made for students of scripture", and a line about evaluating understanding of the Word.
- Host and admin dashboards use the whole screen. On a laptop the host sees the game on the left and the participants on the right (a long list scrolls inside its own box), with the settings across the full width underneath; the admin exercise, exercise detail and device pages follow the same layout. On a phone, each of these is a panel that opens and closes as needed. Scrollbars everywhere are now thin and violet.
- A new "Sunday morning" look across every screen: warm paper pages, a bright royal-blue stage on the TV, and gold light. The RCCG and YAYA logos now appear on the home page, the player screens, the TV, the host dashboard and the admin pages.
- Answer options are now ticket-stub slips: a solid colour strip down the edge, a pale tab with a big letter and a small shape, then the answer. They no longer look like coloured blocks, and press down when tapped.
- Backgrounds have texture instead of flat colour: fine grain on the paper pages, grain, a dot grid and rays of light on the blue stage.
- Settings use the right control for each choice: − and + steppers for numbers (groups, seconds to wait, get-ready countdown, and on the cloud the group limits and each question's time), switches for on/off choices, and side-by-side buttons for two or three options. The cloud question form's type and category use them too.
- The TV now only shows information. The full-screen button and the "click for sound" bar are gone (press F or double-click the TV page for full screen; the host dashboard explains the sound click). Options on the TV are flat read-only lines, not button-like cards. While a question is open a progress bar shows how many have answered, and the results show each option's share and how many of those who answered got it right.
- The host dashboard uses the whole width of a laptop screen: during a game the live view, settings and participants sit in three columns, and the set-up screen has two. Settings are grouped under Groups, Questions and The room, and renaming a group is a tidy lettered row that shows when a name has been changed and can be set back to the usual one.
- Group standings are much clearer. On the TV and the dashboard each group has a bar showing its share of the top score, the leader is picked out in gold, and every row shows what the group scored on the last question and whether it moved up or down. Two facts sit underneath: who leads and by how much, and which group climbed most. These are about groups only.
- The TV lobby is about the groups: big cards with each group's member count that pop as people join, and a bar for each group's share of the room. The game PIN and QR code are in a smaller panel, and the Wi-Fi name is a quiet line at its foot. The dashboard lobby follows the same order, with the Wi-Fi name tucked away until you need it.
- Group names are renamed one card at a time with arrows and lettered chips, and a renamed group is marked.
- The Lo! Quiz laptop and the website now speak protocol 11 (the lobby carries the game PIN). Reload any open screens after updating.

### Fixed

- Results that had reached the cloud could be impossible to find. Their page was only linked from an exercise marked Played or Archived, so a game of an exercise that was Collecting questions (for example, reopened for changes) was stored but invisible. Now the Results tab lists every game received, newest first; an exercise shows its "Results and transcripts" card and a game count whenever it has results; and a file upload links straight to what it received.
- Countdowns no longer start a second too high, such as at 4 for a 3 second get-ready.
