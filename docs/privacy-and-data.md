# Lo! Quiz: privacy, data and the legal pages

What Lo! Quiz does with people's details, and how the public legal pages describe it. The pages must
say what the code does. When one changes, change the other in the same pull request.

> **Not legal advice.** The pages were written from how the product works, not by a lawyer. Have a
> Nigerian data protection lawyer or practitioner read them before real students are asked to rely
> on them. See [Before going live](#before-going-live).

## The public pages

| Page | Route | Source |
| --- | --- | --- |
| Privacy policy | `/privacy` | `apps/web/src/app/privacy/page.tsx` |
| Plain-words privacy for students and parents | `/privacy/students` | `apps/web/src/app/privacy/students/page.tsx` |
| Terms of use | `/terms` | `apps/web/src/app/terms/page.tsx` |
| Cookies and browser storage | `/cookies` | `apps/web/src/app/cookies/page.tsx` |

Shared pieces: `apps/web/src/lib/legal.ts` (contact, regulator, the "last updated" date, the footer
links) and `apps/web/src/components/legal/`. Short notices sit where details are typed: the student
join form (`apps/play`: an agreement to tick, written in full on the phone because it may have no internet) and the teachers' form. Hosts tick their own agreement
on the game dashboard before opening a lobby.
Footer links are on the home page, `/join`, and the admin sign-in.

## Decisions the maintainer made

- **Who is responsible:** each church that runs a quiz is responsible for its students' details. The
  Lo! Quiz team supplies the software and runs the cloud service on the church's behalf, and is
  itself responsible for the website (admin accounts, teachers, visitors).
- **Contact:** the project's GitHub issues page. It is public, so the pages tell people never to put
  personal details in it.
- **Age (changed 7 December 2026):** Lo! Quiz is for people aged 18 and over. Students and teachers
  must each tick "I am 18 years old or older" as well as the agreement, before they can join a quiz or
  send a question. This replaced the first decision, which let under 18s take part with a parent or
  guardian's permission. The app cannot check age, so it is a declaration, and is not recorded.
- **Cloud retention:** results and teachers' details are kept until deleted, and are deleted on
  request.

## What is collected, and where it lives

| Who | Data | Where | How long |
| --- | --- | --- | --- |
| Student | full name, Nigerian phone number, group, each answer with time and correctness | laptop (SQLite) during the game; cloud `participant`, `answer`, `results_upload` after | laptop: deleted once the cloud confirms (spec §7.2); cloud: until deleted |
| Student's phone | session token only (`loquiz.sessionToken`, no name or number) | browser storage | until browser data is cleared |
| Teacher | name, phone, questions, optional picture, edit key (hash in the cloud) | cloud `question`; browser storage (`lo-quiz:teacher`, `lo-quiz:sent:*`, `lo-quiz:draft:*`) | cloud: until deleted; browser: until cleared |
| Admin | name, email, password (hashed by Supabase Auth), sign-in cookie | Supabase Auth, `admin_profile` | until the account is closed |
| Laptop | device name, OS, CPU, memory, disk, console version, fingerprint hash | cloud `device` | until deleted |
| Visitor | IP address, browser, time (hosting logs); `submission_attempt` counts | Vercel and Supabase logs; cloud table | counts: one day; logs: the providers' own periods |

Not collected: email addresses of students, addresses, birth dates, photos, location, payments. No
analytics, ads or trackers. Fonts are bundled, so no third-party font requests. The only third-party
call is Cloudflare Turnstile, and only when both Turnstile keys are set.

Who sees what is fixed by the golden rules in `CLAUDE.md`: the TV and host screens show groups only;
individual results appear only in admin transcripts. The host sees names and the last four digits.

## Known gaps (the pages say so plainly, but they are worth closing)

1. ~~**No way to delete a game's results from the cloud.**~~ **Closed.** An admin can delete a game
   from the exercise's results page ("Delete this game's results"). It removes the session row, and
   the database cascades that to every participant (name and number), answer, question result,
   group result and the saved upload (`apps/web/src/lib/delete-game.ts`; a game that is still live
   is refused). It cannot be undone, and a results file the host saved or downloaded is outside the
   cloud, so it is theirs to delete. There is still no automatic expiry. Deleting a *person* from
   one game (rather than the whole game) and deleting a teacher's question are still by hand.
2. **The room's Wi-Fi is plain HTTP.** Names and numbers travel from phones to the laptop over the
   room's network without encryption. The policy tells churches to use a Wi-Fi that is not open to
   strangers.
3. **Hosting region is not recorded.** The pages say details "may be processed abroad". If the
   Supabase project and Vercel are in Europe or the US, that is a cross-border transfer to be
   checked against the law. Note the regions here once confirmed: _not yet recorded_.
4. **The agreement is not recorded.** A student must tick an agreement on the phone before joining
   (`apps/play/src/player/JoinForm.tsx`), but nothing about it is sent or saved, so a church cannot
   later show who agreed or which wording they saw. Recording it means a new protocol version, an
   engine and results-upload change and a database migration. Do it if a church or a lawyer needs
   proof of consent.
5. **Removed students.** The host's "remove" flags a participant (`removed`); it does not erase them.
   The pages do not claim erasure.

## What the commentary says about children (to verify)

Searched again on 7 December 2026. Still secondary sources, so none of this is on the pages yet.
Several commentaries agree: the Act treats a person under 18 as a child (through the Child's
Rights Act; section 65), and says consent for a child comes from a parent or legal guardian
(section 31(1)), with the controller expected to check age and that the consent is genuine
(section 31(2)–(3)), not rely on an unchecked declaration. If that reading is right, a student ticking
the agreement on their own phone would not prove a parent's permission for an under-18. The
maintainer chose to avoid that route: only people who declare they are 18 or older may take part.
The declaration is still self-declared and not recorded, so a lawyer should say whether it is
enough, and churches must be told not to invite under-18s.

## Before going live

- [ ] A Nigerian data protection lawyer or practitioner has read the four pages.
- [ ] Check whether registering with the Nigeria Data Protection Commission applies (the 2025
      General Application and Implementation Directive sets thresholds by organisation type; the
      secondary sources I found did not give the figures, so read the Directive itself).
- [ ] Confirm the Supabase and Vercel regions, and that their data processing terms are accepted.
- [ ] Tell the churches that Lo! Quiz is for 18 and over: they must not invite under-18s to take part.
- [ ] Confirm the RCCG and YAYA logos may be used as they are on the screens and pages.
- [x] The deletion action exists (gap 1).
- [ ] Make sure someone watches the GitHub issues page for data requests.

## Keeping the pages true

Update the pages (and bump `LEGAL_UPDATED` in `lib/legal.ts`) when any of these change:

- a new thing is collected, a new table holds personal data, or a new place it is sent;
- who can see what, or how long anything is kept;
- a new cookie, storage key or third-party service;
- the contact route, or who is responsible.

`apps/web/src/lib/__tests__/legal.test.ts` checks the links, the contact and the date, and fails if
unfinished wording is left in a page.

## Sources for the research behind the pages

Read as secondary commentary. The text of the Act itself could not be opened from the build
environment, so no section numbers are quoted on the pages. Check them against the statute.

- KPMG, [Nigeria Data Protection Act 2023 review](https://assets.kpmg.com/content/dam/kpmg/ng/pdf/nigeria-data-protection-act2023_kpmg-review.pdf)
- PwC, [Regulatory alert, August 2023](https://pwc.com/ng/en/assets/pdf/regulatory-alert-august-2023.pdf)
- NDPC, [General Application and Implementation Directive 2025](https://ndpc.gov.ng/wp-content/uploads/2025/07/NDP-ACT-GAID-2025-MARCH-20TH.pdf)
- Future of Privacy Forum, [Nigeria's New Data Protection Act, Explained](https://fpf.org/blog/nigerias-new-data-protection-act-explained/)

What the secondary sources agreed on, and the pages rely on: a breach likely to risk people's
rights is reported to the Commission within 72 hours; a policy aimed at children should be written
so children and their guardians can understand it (hence `/privacy/students`). What they did not
agree on or did not show, and so is left unclaimed: the exact age at which a person is a child, and
the registration thresholds.
