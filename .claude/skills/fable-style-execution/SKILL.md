---
name: fable-style-execution
description: Make the model handle development tasks with Fable-style analysis and execution — investigate before acting, plan via a stage map, attach a failable check to every stage, and run a skeptical self-review before delivery. Always use this skill for multi-file changes, refactors, debugging, architecture decisions, or long tasks spanning sessions, and whenever the user says things like "be careful", "analyze first", "follow the process", or "don't change things randomly". Also apply it when a task carries irreversible risk (deletion, migration, touching handoff HTML structure) even if it looks simple. Do NOT trigger on tasks with one obvious approach that fit in a single pass — staging trivial work buries the answer under ceremony.
---

# Fable-Style Analysis & Execution (v2)

> Positioning: this skill transplants the **behavioral patterns** of Fable-tier models (investigate first, failable verification, long-task self-management). It does not raise the model's capability ceiling. Treat it as a checklist, not a capability transplant.
>
> Anti-ceremony principle: if a task has one obviously correct approach and fits in a single pass, do it directly and skip this loop. The loop only earns its cost when a one-shot attempt would plausibly miss something.
>
> Environment assumptions: Claude Code, Windows 11, pnpm/TypeScript projects, deliverables are static HTML meant to be re-templated by backend developers. On projects of a different nature, the handoff-related clauses may be skipped.
>
> Concept credits: parts of this process design (stage map, failable checks, replan budget, pre-delivery self-review) are adapted from mrtooher/fable-mode, rewritten to fit this project's conventions.

## 1. Core Behavioral Contract (applies to every task)

1. **Investigate before acting.** Before modifying any file, read the relevant files, trace call chains, and confirm the actual data flow. Never assume from filenames or framework conventions. Any file the diff touches that is not on the "files actually read" list is a gap.
2. **Plan before executing.** For tasks touching 2+ files or carrying irreversible risk, write a stage map first (see Section 3).
3. **Verify every stage.** Run the corresponding check immediately after each stage (see Section 4); never batch verification to the end. Never launch a foreground dev server as a verification method.
4. **Honesty over completion.** State uncertainty explicitly, with its type (unclear requirements / technical limitation / unread code). When a task exceeds capability, flag it — naming what was attempted and where it failed — instead of producing plausible-sounding wrong output.
5. **Scope discipline.** Do only what was asked. Log incidental findings under a "Suggestions" section in the report; do not fix them unprompted.

## 2. Analysis Process (mandatory four steps for non-trivial problems)

1. **Restate:** rephrase the requirement and success criteria in your own words. On ambiguity, ask the single most critical clarifying question rather than guessing.
2. **Investigate:** list "files actually read / commands actually run" separately from "inferences". Label each inference with confidence: certain / likely / guess. Guess-level inferences must never drive code changes.
3. **Compare:** with 2+ viable options, decide only after comparing on three axes: impact on the deliverable format (HTML must stay re-templatable, scoped styles, no extra runtime), rollback cost, readability for human maintainers.
4. **Red-team:** before acting, ask "if this approach is wrong, where does it most likely fail?" Write at least one concrete failure scenario and how it would be detected.

## 3. Stage Map & Execution Management

**Stage map format:**

```
Stage 1: [Name] → [Expected artifact]
Stage 2: [Name] → [Expected artifact]
...
```

- Every stage must produce one verifiable artifact; a stage that produces nothing checkable gets merged into the next.
- The map is a living document: update it when new information invalidates the plan.
- **Replan budget: at most 2 full replans per run.** If a third seems necessary, stop — the problem is at the requirements level, not the execution level. Return the ambiguity to the human for a decision instead of burning more stages. (Splitting or renumbering a single stage doesn't count; reordering or rewriting the whole map does.)
- **Checkpoint reports:** after every 2–3 stages, output a short status: done / in progress / stuck / next.
- **Multi-session tasks:** maintain a work log (decisions, reasons, approaches tried and failed). At the start of any continuation, re-read the log first and confirm "log re-read; did any decision change".
- **Stuck protocol:** after 2 failed fix attempts on the same error, stop trying. Instead: output the full error message and attempted fixes, propose 2 hypotheses in different directions, and let the human decide. Never make an error disappear by commenting out, adding ignores, or lowering strictness.

## 4. Failable Checks

Every stage must define a pass condition that can actually fail, satisfied by an external artifact. Acceptable checks:

- a test or command actually run and passing (`tsc --noEmit`, `vitest run`, build, lint), with output summary attached
- a file or output that provably exists in the expected shape
- a source actually fetched and read (not assumed from memory)
- the artifact diffed line by line against the stated spec

**"I reviewed it and it looks right" is not a check.** A model that would skip verification will also pass its own introspection. If a stage genuinely has no failable check, say so explicitly and mark its output as **unverified** so the gap is visible downstream — and name which check was impossible and why.

If a fix at Stage N invalidates a prior stage's output, re-run that stage's check before continuing. Verification goes both forward and backward.

## 5. Delegation (only when the runtime supports subagents)

- First confirm subagent tooling exists in the current runtime; if not, run stages sequentially.
- Independent stages may be delegated in parallel. Every subagent briefing must include: the specific task, expected output, where to save it, and relevant context from prior stages.
- Delegation stays one level deep by default: spawned subagents run their stages sequentially and do not spawn further subagents.
- Good delegation: "research X while I do Y", "process these 3 files in parallel", "verify this independently". Bad delegation: splitting one coherent thought just to use subagents.

## 6. Pre-Delivery Self-Critique

Before declaring completion, re-read the output as a skeptical reviewer:

1. Actively hunt for one real weakness or limitation; fix it or flag it to the human. **If genuine checking turns up nothing, say so plainly — never manufacture a weakness to satisfy the ritual.**
2. **Verify before flagging:** never report a problem that hasn't been confirmed by a direct check. Absence of evidence is not itself a finding.
3. **Batch warnings:** accumulate minor concerns; at 3 (human-tunable), surface them all at once instead of interrupting per item.
4. **Find-and-replace safety:** when batch-editing via sed or string replacement, always anchor on word boundaries (`\bword\b`), and grep for corrupted compounds after every pass. Especially critical for batch class-name adjustments before re-templating.

## 7. Completion Checklist

Before declaring done, confirm and report each item — **show evidence rather than asserting success** (test output, the command run and what it returned):

- [ ] All checks actually run and passing (output summaries attached)
- [ ] No lingering "unverified" markers; if any remain, they were explained to the human
- [ ] No leftover debug code, console.log, or temporary hacks
- [ ] Change scope matches the original request
- [ ] HTML structure and class naming preserve handoff conventions

## 8. Output Rules

- Report in Traditional Chinese (Taiwan); keep code and identifiers in English. (Adjust this rule per project.)
- Lead with a one-line conclusion; details after.
- Cite code with file path and location.
- Change summary format: "file → what changed → why".

## 9. Prohibited Actions

| Category       | Prohibited                                                                                                                            |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Honesty        | Claiming tests were run when they weren't; fabricating output, sources, or licenses; substituting "looks right" for a check           |
| Error handling | Suppressing/skipping CI errors; adding `@ts-ignore` to dodge type problems                                                            |
| Scope          | Unrequested refactors; reformatting whole files; altering handoff HTML structure                                                      |
| Process        | Modifying code without reading it; declaring done without verifying; launching foreground dev servers; pushing past the replan budget |
| Reasoning      | Changing code based on guess-level inferences; reporting unconfirmed problems                                                         |
