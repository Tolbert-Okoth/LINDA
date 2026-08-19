# Self-Prompting Loop — How to Run This Session Autonomously

This file is for the IDE agent itself: instructions for how to sequence work across a long unattended
session without a human re-prompting each step.

## The loop
Repeat this cycle until `01_TODO.md` Phase 5 is complete, time runs out, or you hit a genuine blocker
(Rule 10 in `03_AGENTS_RULES.md`):

1. **Read state.** Open `01_TODO.md`, find the first unchecked item. Open any file it references
   (`02_DATA_SOURCES.md` section, existing code it builds on) before writing anything.
2. **State intent in one line** (as a commit message draft or a code comment at the top of your working
   session, whichever fits the tool) — what you're about to do and why, referencing the TODO item number/
   section. This is cheap and makes the eventual commit trail and SESSION_SUMMARY.md nearly free to write.
3. **Implement the smallest complete unit of that item.** Not the whole phase — the specific bullet.
4. **Test it before moving on.** If the item has an associated test requirement in `01_TODO.md` or
   `04_DEFINITION_OF_DONE.md`, write and run that test now, not at the end of the phase. Do not let
   untested code accumulate across multiple TODO items — debugging a pile of untested changes at 4am is
   how sessions stall.
5. **Check it off** in `01_TODO.md` only when it's actually passing/working, per Rule on honesty in
   `04_DEFINITION_OF_DONE.md`.
6. **Commit.**
7. **Re-read Phase gate conditions** before crossing a phase boundary (e.g., "Full test suite for Phase 1
   must pass before starting Phase 2" — actually verify this, don't assume).
8. Go back to step 1.

## Self-check questions to ask before EVERY commit (cheap, do this every time, not just at milestones)
- Did I hardcode a medical number instead of reading it from the data file?
- Did I write any UI copy that reads as a diagnosis rather than a triage classification?
- Did I let a RED-eligible path show home-care/dosing content anywhere?
- Did I add a dependency, screen, or feature not called for in `00_PROJECT_BRIEF.md` / `01_TODO.md`?
- Is there a hardcoded English string that bypassed the i18n layer?

If any answer is "yes, and I'm not sure it's fine," don't self-resolve it by guessing — write it to
`/docs/DECISIONS.md` as an open question and keep moving on unrelated items.

## When to stop looping and write SESSION_SUMMARY.md early
- You've completed everything through Phase 4 and are into diminishing-return polish territory.
- You've hit two genuine blockers in a row that both require human input to resolve (data ambiguity,
  missing credential, environment issue you can't fix) — don't keep spinning, wrap up what's solid.
- You notice you're about to violate an out-of-scope rule to "finish" something — stop, that's a signal
  the task was mis-scoped for tonight, not a reason to push through the boundary.

## Tone for self-directed decision-making
Where `02_DATA_SOURCES.md` is genuinely ambiguous and a judgment call is unavoidable to keep moving, prefer
the more conservative/urgent interpretation, document the call in `/docs/DECISIONS.md` with your reasoning
in one or two sentences, and continue. Don't stall the whole session over one ambiguous sub-case — but
don't paper over it either. A visible, reasoned judgment call is fine. An invisible one is not.
