# Bible study contact tracker

_Started 2026-07-08 06:38 UTC_

---

## User

I want to make an app for managing my contacts. I go out and meet many people and get their contact information. Sometimes I'm by myself, and sometimes I'm with one or two other people, and we are preaching to them and hoping that they will do more Bible studies.
I want to be able to have an app where I can keep track of:
- when I called them
- when I reached out to them
- when I texted them
- how many times they did not answer or didn't respond
- how many times they called back
- how many times they texted back
- how many times we studied
- how many times we virtually studied
- how many times we met in person
- how many times they came to the church
- how many days have passed since the last contact
- when I reached out to them
- things like that
It would be nice if, say, I am preaching with Sky and then I get the contact number of Dominic. Then I go and study with Dominic. Now, in the app, I put that Dominic studied this subject, but if it lets Sky know too, that would be a great app.

## Assistant

This sounds like a ministry contact-tracking app — great use case. A few questions before I design it:

_[tool: questions_v2]_

## User

Questions answered:
- platform: Phone (mobile app)
- fidelity: Working interactive prototype
- key_screens: Quick-log (fast entry right after a call/text/study), Dashboard (overview of everyone needing follow-up), Team/partner sharing view, Study progress tracker (subjects covered), Contact detail (full history + stats), Contact list (sorted by days since last contact), Other
- logging: Both — quick tap, optional note
- sharing: Contacts are shared with whoever was there when you met them
- studies: 
The lessons are in the Elohim Academy folder on my user folders. There are:
- 50 Elohim Academy subjects
- 20 Staff of Moses subjects
- 50 Feed My Sheep
- reminders: Yes — with a suggested daily follow-up list
- vibe: Warm & friendly (soft colors, rounded)
- variations: 2–3 variations of the main screens

## Assistant

_[tool: update_todos]_

## Assistant

_[tool: list_files]_

_[tool: tool_search_tool_bm25]_

_[tool: googledrive__search_files]_

_[tool: tool_search_tool_bm25]_

_[tool: tool_search_tool_bm25]_

_[tool: googledrive__search_files]_

_[tool: googledrive__read_file_content]_

_[tool: tool_search_tool_bm25]_

I found the 50 Elohim Academy subjects. Let me look for the Staff of Moses and Feed My Sheep lists.

_[tool: googledrive__search_files]_

_[tool: googledrive__search_files]_

_[tool: googledrive__search_files]_

_[tool: googledrive__search_files]_

_[tool: googledrive__search_files]_

_[tool: googledrive__search_files]_

_[tool: read_skill_prompt]_

_[tool: copy_starter_component]_

_[tool: write_file]_

_[tool: dc_write]_

_[tool: ready_for_verification]_

Done — the prototype is live. What's there:

- **1a (Honey)** — fully interactive: Today (follow-up list with day counters + quick log buttons), People (sorted by longest silence), Quick log (tap who + what happened, subject picker for studies, optional note), Studies (progress per person with next lesson), Team (shared-activity feed), and full contact detail with all your counters (calls/no answers, texts/no replies, called back, texted back, studies in-person/virtual, met, church visits).
- **Sharing works the Sky + Dominic way**: contacts carry whoever was present when met; logging shows "Sky will see this update" and the Team feed shows everyone's activity.
- **1b / 1c** — sage-green rows and dark-mode alternates of the home screen (static, for direction picking).
- Curriculum: all 50 Elohim Academy subjects are real (from your Drive doc). Staff of Moses has 6 real titles + placeholders; Feed My Sheep is numbered placeholders — point me at list docs and I'll fill them in.
- Tweak: the "needs follow-up" threshold (default 5 days) is adjustable in the Tweaks panel.

Tell me which visual direction (1a/1b/1c) you prefer and I'll build the whole app in it.

## User

All the subjects are in the same folder. They just may not be listed as staff of moses and feed my sheep but thats what I want it called in the app (Preaching Academy instead of Feed my Sheep). Buttons should be EA, SM, PA - multiple subjects should be made possible. I like 1a design.

## Assistant

_[tool: googledrive__read_file_content]_

_[tool: googledrive__read_file_content]_

_[tool: grep]_

_[tool: write_file]_

_[tool: dc_write]_

_[tool: ready_for_verification]_

_[tool: snip]_

_[tool: snip]_

**Contact Tracker v2** is up — the 1a design as the single app:

- Courses renamed: **EA / SM / PA** buttons (Preaching Academy replaces Feed My Sheep).
- **Multi-subject studies**: when logging a study, pick the course, then tap every subject you covered (already-done ones are marked); the save button shows "Save 3 subjects". Progress merges per course, and a contact can be in multiple courses at once (see Maria — EA + SM).
- Your reminder threshold of 7 days carried over.

One caveat: the "70 Subjects" PDF read cut off before subjects 51–70, so SM (beyond the 5 titles I have) and PA still show numbered placeholders. If you paste those subject lists (or point me at a doc that lists just the titles), I'll drop them in.

## User

This spreadsheet has all the subjects.
I want logging what happened to be more simplified. Add a Follow Up and DNC option. Is it possible for it to be automatically logged or be prompted to log when calling or texting the contact from our phone? Or even contacting them through the app? Also scheduling a Bible study would be a great feature.
Even multiple courses and subjects should be able to log at one time. Add a response level with 5 options from Negative to Positive.

## Assistant

_[tool: read_file]_

_[tool: googledrive__read_file_content]_

_[tool: run_script]_

_[tool: tool_search_tool_bm25]_

_[tool: tool_search_tool_bm25]_

_[tool: snip]_

_[tool: dc_write]_

_[tool: ready_for_verification]_

_[tool: update_todos]_

**v3 is live.** What's new:

- **Simplified logging** — 8 clear actions: Called, Texted, Studied, Schedule a study, Met in person, Came to church, Mark: Follow Up, Mark: DNC. Call/Text get a single outcome pick (answered / no answer / they called me back).
- **Response level** — 5-point Negative→Positive scale appears whenever they actually responded; shows in history ("response 4/5").
- **Follow Up / DNC** — Follow Up pins them to the top of Today; DNC greys them out and removes them from follow-up lists (see Rob K.).
- **Scheduling** — pick date/time + course/subjects; upcoming studies show on Today and on the contact's card.
- **Call/Text from the app** — Call and Text buttons dial/message their real number (tel:/sms:), and when you come back the app prompts "Just called Dominic? Log what happened." That's the realistic behavior for a phone app: iPhones don't let apps see calls you make outside the app, so prompt-on-return is the standard pattern (Android could go further with call-log access).
- **Multi-course + multi-subject in one log** — e.g. EA #6, #7 + SM #1 in a single study entry (see Maria's history).

Two caveats: your spreadsheet's subject tabs didn't come through my Drive access (only the dashboard tab is readable) — easiest fix is to export each subject tab as CSV and attach, or paste the titles. Also, the dashboard shows courses **Sermon Preaching (57), Staff of Moses (20), Feed My Sheep (50), M.U. & Truth (70)** — should the app use these four instead of EA/SM/PA?

