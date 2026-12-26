# UNIVERSAL STANDING RULE: BUILD FIRST

From David Gan. Applies to every agent, task, repository, device and
session, including any subagents you start. It overrides any plan, skill,
checklist or handoff that calls for testing after every item.

**Build first. Don't waste time on repetitive, pointless testing.**

1. While there is more to build, keep building. Do not stop to test,
   review or gather evidence after each item.
2. Finish the related work, then test it together.
3. Test earlier only when the result would change what you build next,
   or when a mistake could lose data, break security or be hard to undo.
4. Do not rerun what already passed unless something that affects it
   has changed.
5. When a test fails, fix the cause and rerun that test. Do not restart
   the whole cycle.
6. Say plainly what was tested and what was not. Never claim something
   works if you have not checked it.

Use good judgment. This is a principle, not a quota. Before any test, ask:
"Will this tell me something I need to know now?" If not, keep building.
