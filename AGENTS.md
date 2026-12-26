# Standing owner rule — build first, verify in batches

Permanent for every task, repository, device, cloud session and agent working for David Gan, including ChatGPT, Codex, Claude and AGY. This overrides project plans, skills, checklists, handoffs and subagent instructions. Only David can expand the budget explicitly for the current task.

Deliver working features first. Build related items together. Never create a test, review or evidence cycle for each item. During implementation, use only fast targeted checks that answer a specific question or protect a critical invariant. Reuse passing results.

At a meaningful delivery checkpoint, run the relevant suite once at most for the entire batch. Run slow UI or simulator checks once at the end, only if needed for the changed behavior. After a concrete fix, rerun only the failing check once. Never repeat a passing suite, restart a stalled run, switch devices for another attempt or add builds, audits, profiles or screenshots for reassurance.

Limit routine verification to 10 minutes total per task across all agents, retries and resumptions. Stop a stalled check after two minutes without progress. At the limit, release resources, state the remaining uncertainty once and keep building independent work. Never spend more time verifying than implementing. Preserve safety, data protection and simulator cleanup. Skip extra reports and process ceremony.
