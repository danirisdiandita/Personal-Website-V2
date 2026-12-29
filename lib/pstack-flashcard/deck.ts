export interface SkillCard {
  readonly name: string;
  readonly kind: "skill" | "principle";
  readonly usage: string;
  readonly description: string;
  readonly example: string;
}

export type Platform = "claude" | "codex";

// Adapted from pstack, MIT License, Copyright (c) 2026 Lauren Tan.
export const DECK = [
  {
    name: "poteto-mode",
    kind: "skill",
    usage: "starting any non-trivial task with full rigor, with the right playbook and the other skills picked for you",
    description:
      "The default entry point to pstack. It matches your task to one of its playbooks, such as bug fix, feature or refactoring, puts the steps in a todo list, and runs other skills as those steps need them. Give it a goal and a check that shows when the work is done.",
    example:
      "this pr has a subtle bug where the scroll drifts every 750ms even when idle. repro first, then fix and verify.",
  },
  {
    name: "poteto-help",
    kind: "skill",
    usage: "asking which pstack skill, playbook or principle fits your situation, and getting a prompt you can send",
    description:
      "Answers questions about pstack itself: setup, starting a task, picking a skill, or fixing a run that went wrong. It gives you the answer and at most one example prompt to send. It does not start the work.",
    example: "which skill should i use to review this branch?",
  },
  {
    name: "setup-pstack",
    kind: "skill",
    usage: "choosing which AI model handles each role and how much reasoning budget it gets",
    description:
      "Detects the models you can use, asks for a large, medium or small reasoning budget, and writes a rule that maps each role to a model. The rule applies to new sessions. Run it after you install pstack, or again when runs cost too much or a better model comes out.",
    example: "switch me to the medium budget and keep the review panel as it is.",
  },
  {
    name: "how",
    kind: "skill",
    usage: "getting a walkthrough of what a part of the code does today, or finding out where new code should live",
    description:
      "Sends a read-only agent through the code and returns an explanation written for a senior engineer who is new to that area. It covers the architecture and the runtime flow. Use it before you change code you don't understand.",
    example: "do we cancel runs? do we have an n+1 when we look up every run to cancel?",
  },
  {
    name: "why",
    kind: "skill",
    usage: "tracing the reasons behind a past decision through commits and PR discussions, with sources cited",
    description:
      "Answers from the record instead of the code: the commits and PR discussions that introduced something and each later change to it. It cites what the authors wrote, marks its own inferences, and says what the record does not answer. Use it before you undo a decision that looks odd.",
    example: "was the retry limit set to five? does the reason still hold?",
  },
  {
    name: "teach",
    kind: "skill",
    usage: "getting a change or subsystem explained until you truly understand it, built up one diagram at a time",
    description:
      "Runs the how and why skills and blends their findings into one plain explanation that starts small and goes deeper when you ask. For anything with three or more moving parts, it draws a series of diagrams that each add one part. Use it when a summary is not enough.",
    example: "me how this PR changes retries. convince me it fixes the cause and not the symptom.",
  },
  {
    name: "in-your-own-words",
    kind: "skill",
    usage: "having the agent play back your goal and the problem you are solving before it starts",
    description:
      "The agent says what it thinks you want and what problem you are trying to solve. A wrong reading shows up before any work is done. Use it after a long or messy request.",
    example: "we keep losing edits on the settings page and support is drowning, so maybe autosave, or at least a warning?",
  },
  {
    name: "sharpen",
    kind: "skill",
    usage: "making a prompt deeper, not bigger, before you send it",
    description:
      "Rewrites your prompt around four things: what a top professional would do that you did not ask for, the raw material they would start from, their methods and tools, and an outside check that the result is right. You get the prompt back. It does not do the task.",
    example: "write a migration guide for the v2 config format.",
  },
  {
    name: "bro",
    kind: "skill",
    usage: "hearing the agent's last message again in simple human language, without jargon",
    description:
      "Restates the previous message more simply and briefly, like one person talking to another. Use it when a reply is correct but you can't follow it.",
    example: "you lost me at the cache invalidation part.",
  },
  {
    name: "ketchup",
    kind: "skill",
    usage: "seeing what changed in this one chat since your last message, with every decision that waits on you",
    description:
      "Tells you what happened while you were away, in plain words and small visuals. It then lists each call you need to make, with the agent's pick, the evidence and the risk, so you can decide from the reply alone. It covers only the current chat, so use recall for work spread across several.",
    example: "i was in meetings all afternoon. what needs me?",
  },
  {
    name: "recall",
    kind: "skill",
    usage: "rebuilding your context on a topic from recent chats, PRs and issues before you resume the work",
    description:
      "Searches your own recent chat history, the last 7 days by default, and shared records such as source control and the issue tracker. It checks what it finds against the live state and returns a short brief: where things stand, the recurring problems and the next move. Use it when you come back to a topic after a break.",
    example: "my work on the virtualized list from yesterday, then read this bug report.",
  },
  {
    name: "architect",
    kind: "skill",
    usage: "settling types, signatures and module boundaries before you write code that several parts will call",
    description:
      "Traces every system the change touches, sketches two different shapes for it, and picks the one where each piece of state has one owner and callers need to know least. It redesigns if the same workaround keeps coming back during the build. For a large or contested design it runs arena instead of sketching alone.",
    example: "design the import pipeline before writing any code. i care most about how callers use it.",
  },
  {
    name: "interrogate",
    kind: "skill",
    usage: "having several AI reviewers try to break a diff or design, keeping only the failures they prove by running code",
    description:
      "Gives your change and its intent to several agents, usually on different models, and each one tries to break it. A finding survives only if rerunning its command shows a real failure. You get a report, and nothing is fixed for you.",
    example: "the whole branch, but skeptically. no nitpicks unless it's an actual bug or regression.",
  },
  {
    name: "blast-radius",
    kind: "skill",
    usage: "finding what a small-looking diff could break elsewhere, and proving the one fact that makes it safe",
    description:
      "Looks past the diff for the damage a text search misses, such as timing, wire formats, database columns and library internals. It finds the one fact the change's safety depends on and tries to prove it by running real code. If it can't, it says unproven.",
    example: "this PR only changes when we evict cache entries. what else could it break?",
  },
  {
    name: "tdd",
    kind: "skill",
    usage: "fixing a bug by first writing a test that fails because of it, when a cheap local test is possible",
    description:
      "Writes the smallest test that shows the bug, confirms it fails for the right reason, makes the fix, then reruns the test. If a test would need heavy setup or fragile mocks, it skips it and uses the closest useful check instead.",
    example: "the csv export drops its last row when the file has no trailing newline.",
  },
  {
    name: "unslop",
    kind: "skill",
    usage: "editing AI-sounding patterns out of any piece of writing",
    description:
      "Scans text for signs of AI writing, such as filler, stock vocabulary, forced groups of three and long dashes, then rewrites it. The meaning stays the same and the tone still fits. Use it on anything a person will read.",
    example: "the readme changes, no emdashes",
  },
  {
    name: "technical-writing",
    kind: "skill",
    usage: "drafting or reviewing docs, RFCs, readmes, PR descriptions and commit messages against one style standard",
    description:
      "Picks one mode for the document first: tutorial, how-to, reference or explanation. Then it works sentence by sentence so a tired engineer understands it on the first read. It also applies unslop, which covers AI patterns only.",
    example: "review the readme changes",
  },
  {
    name: "no-comments",
    kind: "skill",
    usage: "having a fresh reviewer strip explanatory notes out of your code before review, then fixing the problems they excused",
    description:
      "Starts a separate agent called Comment Sicko that did not write the code, so it has no reason to defend its comments. Accepted findings are fixed at the cause instead of explained in a comment. If a comment claims a constraint, the skill offers to turn it into a type, test or lint.",
    example: "the diff",
  },
  {
    name: "arena",
    kind: "skill",
    usage: "running several attempts at the same brief in parallel, then merging the best parts into one result",
    description:
      "Every agent gets the same prompt and works in its own space. The coordinator scores the results, usually with a separate judge, picks a base, adds the best ideas from the others by hand, and verifies the outcome. Use it when one attempt could lock in the wrong shape.",
    example: "this, 5 candidates. the cache key format is expensive to change later.",
  },
  {
    name: "swarm",
    kind: "skill",
    usage: "splitting independent checks or slices of work across parallel workers and getting one combined report",
    description:
      "Gives each worker its own slice, or races several workers on the same brief under a rule set in advance. Each one reports PASS, ISSUES or BLOCKED with evidence, and you get one table that includes any gaps. Use it for coverage, and use arena to combine several attempts into one design.",
    example: "check every package under packages/ against its check.sh. one worker per package. one report.",
  },
  {
    name: "show-me-your-work",
    kind: "skill",
    usage: "keeping a log of each decision, its reason and its evidence, so you can review an unattended run later",
    description:
      "Writes one row per decision to a TSV file: what, why, a link to the evidence, and the result. Before it hands back, it checks the log against the transcript, and an agent on another vendor's model flags risky choices. The log stays local unless a reviewer needs it.",
    example: "keep a decision trail i can review when i'm back.",
  },
  {
    name: "figure-it-out",
    kind: "skill",
    usage: "running a large or unusual change that no existing playbook fits, in a way you can audit after stepping away",
    description:
      "Designs a custom playbook for the task before any code is written. It defines done as a check that can fail, splits the work into small units, and tests each one before the next. It also logs its decisions so you can trust the result when you return.",
    example:
      "i'm stepping away. migrate every caller from the synchronous store to the new async one, keeping behavior identical. i want to trust it was done right when i'm back.",
  },
  {
    name: "reflect",
    kind: "skill",
    usage: "turning the lessons of the session you just finished into edits to the skills it used",
    description:
      "Reads the whole conversation for corrections, discoveries and skipped checks that would still matter in six months. It sorts the proposed skill edits into accepted, rejected and backlog, then waits for your approval. Use it right after a task that taught you something.",
    example: "that took too long. capture what we learned so the next run doesn't repeat it.",
  },
  {
    name: "reframe",
    kind: "skill",
    usage: "learning the expert words for something you are building but can't name, so you can ask for it clearly",
    description:
      "Starts from your files and description and gives you 8 to 12 expert terms, ranked by how much each would change what gets built. It also borrows terms from two or three neighboring fields and checks every link it cites. Then it rewrites your description with the new words.",
    example: "the settings page saves some fields right away and others only on submit, and people lose edits.",
  },
  {
    name: "typescript-best-practices",
    kind: "skill",
    usage: "applying rules such as discriminated unions, unknown over any, and no casts to .ts and .tsx files",
    description:
      "A table of concrete TypeScript rules that turns the type-system-discipline principle into syntax. It covers branded types, exhaustive switches, parsing at boundaries and more. It does not load on its own, so name it when a task touches TypeScript.",
    example: "clean up the types in src/api/client.ts. there are too many casts.",
  },
  {
    name: "benchmark-checklist",
    kind: "skill",
    usage: "answering seven questions about a speedup or regression you measured before you report it",
    description:
      "Vets a performance number with evidence from real runs: what limits it, whether both sides were tuned, whether it breaks a physical limit, whether anything errored, whether it repeats, whether it matters, and whether the work happened at all. The verdict is faster, slower, no measurable difference or inconclusive.",
    example: "vet this 40% speedup before it goes in the pr description",
  },
  {
    name: "create-verification-skill",
    kind: "skill",
    usage: "giving agents a scripted way to launch your app, use it like a person would, and capture proof that it works",
    description:
      "Studies the repo and generates a project-local skill with exact steps to launch, check, drive and clean up your app, plus a map of its main features. It runs the result once from start to finish before handing it over. Use it when a project has no scripted way to prove what the app does.",
    example: "for the web app in this repo. it needs a seeded database before you can log in.",
  },
  {
    name: "maintain-verification-skill",
    kind: "skill",
    usage: "bringing an app-driving test skill and its feature map back in line after the app has changed",
    description:
      "Reads the source behind each mapped feature in parallel, then drives every feature once in the live app. It ends as clean, changed with at most one PR of proven corrections, or blocked. It never edits product code, so a real bug is reported and not hidden.",
    example: "audit the verify skill. we redesigned checkout last week.",
  },
  {
    name: "correct",
    kind: "skill",
    usage: "making the mistakes that agents keep repeating in your repo impossible to repeat",
    description:
      "Looks through commits, reverts and review comments for mistakes that happened at least twice. It fixes each kind at the highest level that works: architecture first, then types and lint, then tests, with docs last. Each new check must fail on a real past mistake.",
    example: "agents keep calling the database client directly instead of going through the repository layer",
  },
  {
    name: "no-prose",
    kind: "skill",
    usage: "cutting down bloated agent instructions by turning rules into code or lints and deleting text that doesn't help",
    description:
      "Audits files such as AGENTS.md, CLAUDE.md, skills and architecture docs. Claims a check can enforce become types, lints or tests, and claims that repeat the code are deleted. Remaining text can be put through a blinded trial, and anything that doesn't improve results is removed.",
    example: "audit AGENTS.md and everything under docs/architecture",
  },
  {
    name: "automate-me",
    kind: "skill",
    usage: "turning your own working habits, found in your past chats, into a personal skill that agents follow",
    description:
      "Looks through your recent chats in the current workspace for repeated preferences, asks you which ones matter, and drafts a skill named after you, such as jay-mode. Run it again later to update that skill with newer habits.",
    example: "update my mode skill with everything since its last edit",
  },
  {
    name: "ketchup-video",
    kind: "skill",
    usage: "watching a short subtitled recap of this chat, with the decisions that wait on you as text below it",
    description:
      "Does the same job as ketchup, but shows what happened in a silent video of at most 10 slides. The decisions stay as text so you can answer them. Use it when pictures and motion explain the work better than a written summary.",
    example: "i've been away since this morning. show me what happened with the checkout redesign.",
  },
  {
    name: "create-formal-verification-skill",
    kind: "skill",
    usage: "checking that risky code such as a race, retry or parser keeps one promise in every case in scope, not only tested ones",
    description:
      "Picks the property where a bug costs the most and tests reach the least, then checks it with a tool that fits, such as a model checker, a verifier or a proof assistant. It shows that the check fails on broken code. It leaves a project-local skill so later changes can be rechecked.",
    example: "the job lease and retry logic. a job must never run twice at once.",
  },
  {
    name: "maintain-formal-verification-skill",
    kind: "skill",
    usage: "updating a model or proof after the code it describes has changed, and telling drift from a real bug",
    description:
      "Finds the commits that touched code covered by a model checker, proof or verifier, updates the model to match, and reruns it. For each failure it says whether the model was out of date or the code is wrong. Use it after merges or refactors that skipped the check, because an old model can still pass.",
    example: "we refactored the retry queue last week. is the model still true to the code?",
  },
  {
    name: "statechart",
    kind: "skill",
    usage: "drawing a TLA+ model or Lean 4 proof as diagrams that mark each broken rule or unproven gap",
    description:
      "Checks the model or proof, then draws it as Mermaid diagrams in plain words. A TLA+ model comes with the shortest path to each broken rule, and a Lean 4 proof with its lemmas, gaps and failing steps. Use it when the person who owns the behavior needs to see it, not read a spec.",
    example: "what the user sees when they edit a note offline",
  },
  {
    name: "make-bot-ui",
    kind: "skill",
    usage: "building a web page whose buttons wake your Grok agent through a webhook",
    description:
      "For Grok Bot users. It sets up a webhook routine and a small local server, so a click on your page sends JSON that wakes the bot. The secret key stays on the server, and the skill also covers opening the page to your devices over Tailscale.",
    example: "make a page where i swipe through my review queue and each swipe tells the bot to approve or skip.",
  },
  {
    name: "principle-laziness-protocol",
    kind: "principle",
    usage: "refactoring or sizing a diff when you are tempted to add another abstraction or layer",
    description:
      "Prefer deleting code, and make the smallest change that solves the problem. Keep each decision in one place instead of repeating it. You rarely type this command, because poteto-mode applies the rule when a task calls for it and you can steer a run by saying \"laziness protocol\".",
    example: "this diff adds three helpers for one call site. cut it to the smallest change that fixes the bug.",
  },
  {
    name: "principle-foundational-thinking",
    kind: "principle",
    usage: "choosing core types and data structures before writing any logic",
    description:
      "Get the shape of the data right first, so the code that follows becomes obvious. Ask what happens if two actors change the same state, and set up shared pieces such as CI and types early. You rarely type this command, because poteto-mode applies the rule when a task calls for it and you can steer a run by saying \"foundational thinking\".",
    example: "settle the order and refund types before you write any of the checkout logic.",
  },
  {
    name: "principle-redesign-from-first-principles",
    kind: "principle",
    usage: "fitting a new requirement into existing code as if it had been there from day one",
    description:
      "Don't bolt the change on. Ask what you would build if you started today with this requirement, carry that through types, docs and examples, then deliver it in steps. You rarely type this command, because poteto-mode applies the rule when a task calls for it and you can steer a run by saying \"redesign from first principles\".",
    example: "we now need teams as well as single users. don't add a teamId flag everywhere, rethink the account model.",
  },
  {
    name: "principle-attack-the-premise",
    kind: "principle",
    usage: "the moment when two or more fixes that share one assumption have failed the same check",
    description:
      "Suspect the shared assumption, not the fixes. Write it down in one sentence and find an observation that would come out differently if it were false, before you try another fix. You rarely type this command, because poteto-mode applies the rule when a task calls for it and you can steer a run by saying \"attack the premise\".",
    example: "that's the third cache fix that didn't stop the stale reads. test whether the cache is involved at all.",
  },
  {
    name: "principle-subtract-before-you-add",
    kind: "principle",
    usage: "ordering a change so dead code goes first and the new work builds on a simpler base",
    description:
      "Remove dead code, redundant validators and leftover stubs, then build. Work for the usage you can see, not for cases you imagine. You rarely type this command, because poteto-mode applies the rule when a task calls for it and you can steer a run by saying \"subtract before you add\".",
    example: "delete the obsolete adapters first, then design what's left.",
  },
  {
    name: "principle-minimize-reader-load",
    kind: "principle",
    usage: "making hard-to-trace code easier to follow by cutting layers and hidden state",
    description:
      "Count the layers between a question and its answer, and the state someone must hold in their head. Inline wrappers that have one caller and keep mutable state in the smallest scope. You rarely type this command, because poteto-mode applies the rule when a task calls for it and you can steer a run by saying \"minimize reader load\".",
    example: "i have to open five files to see where userId comes from. collapse the pass-through layers.",
  },
  {
    name: "principle-outcome-oriented-execution",
    kind: "principle",
    usage: "a planned rewrite or migration that goes straight to the target design and skips temporary compatibility code",
    description:
      "Aim for the end state instead of keeping every step in between fully stable. Planned, limited and reversible breakage is fine if you say where it is allowed and verify everything at the end. You rarely type this command, because poteto-mode applies the rule when a task calls for it and you can steer a run by saying \"outcome-oriented execution\".",
    example: "move the app to the new router. don't build a shim that supports both, and say what breaks along the way.",
  },
  {
    name: "principle-experience-first",
    kind: "principle",
    usage: "a product or scope tradeoff between what delights the user and what is easy to build",
    description:
      "Choose the user's delight over the builder's convenience, and ship a few polished features instead of many rough ones. The user can also be a colleague who imports your library or maintains the code next. You rarely type this command, because poteto-mode applies the rule when a task calls for it and you can steer a run by saying \"experience first\".",
    example: "a full page reload after saving is easier to build, but it loses the scroll position. pick what's best for the person using it.",
  },
  {
    name: "principle-exhaust-the-design-space",
    kind: "principle",
    usage: "a new kind of interaction or structure with no precedent in the codebase, where one idea is not enough",
    description:
      "Build two or three competing prototypes and compare them side by side before you commit. It also fits product choices that depend on how something feels to use. You rarely type this command, because poteto-mode applies the rule when a task calls for it and you can steer a run by saying \"exhaust the design space\".",
    example: "we've never had a drag and drop timeline. build three versions i can try before we pick one.",
  },
  {
    name: "principle-build-the-lever",
    kind: "principle",
    usage: "doing non-trivial work with a script, codemod or generator that a reviewer can rerun, instead of by hand",
    description:
      "Do the first unit by hand, then write the smallest tool that does or proves the rest. The bar is whether the work is trivial, not whether it repeats. You rarely type this command, because poteto-mode applies the rule when a task calls for it and you can steer a run by saying \"build the lever\".",
    example: "don't edit all 80 call sites by hand. write a codemod and prove it on the first one.",
  },
  {
    name: "principle-model-the-domain",
    kind: "principle",
    usage: "replacing scattered conditionals in stateful code with one structure, such as a state machine or lookup table",
    description:
      "Put the rules of the problem into a data structure so that invalid states can't be written and branches disappear, but leave simple, local code alone. A second boolean that must stay in sync with the first is a sign you skipped this. You rarely type this command, because poteto-mode applies the rule when a task calls for it and you can steer a run by saying \"model the domain\".",
    example: "isLoading, isError and isRetrying can contradict each other. turn them into one state.",
  },
  {
    name: "principle-boundary-discipline",
    kind: "principle",
    usage: "deciding where validation and error handling belong, so data is checked once on entry and trusted inside",
    description:
      "Check data where it enters from the command line, config, the network or an outside API, then trust your types. Keep business logic in pure functions with a thin shell around them. You rarely type this command, because poteto-mode applies the rule when a task calls for it and you can steer a run by saying \"boundary discipline\".",
    example: "we null-check the config in nine places. parse it once at startup and remove the rest.",
  },
  {
    name: "principle-type-system-discipline",
    kind: "principle",
    usage: "designing signatures so the compiler rejects impossible states and mixed-up values",
    description:
      "Give values that mean different things different types, parse outside data before you use it, handle every variant, and derive types from the schema that owns them. It applies to any statically typed language. You rarely type this command, because poteto-mode applies the rule when a task calls for it and you can steer a run by saying \"type system discipline\".",
    example: "someone passed a userId where an orgId was expected and it compiled. make that impossible.",
  },
  {
    name: "principle-make-operations-idempotent",
    kind: "principle",
    usage: "commands and loops that may crash or be retried, so every run ends in the same correct state",
    description:
      "Read the current state, compare it with the goal and apply only the difference. Ask what happens if this runs twice, or if the last run stopped at any point. You rarely type this command, because poteto-mode applies the rule when a task calls for it and you can steer a run by saying \"make operations idempotent\".",
    example: "the import job crashed halfway and the rerun created duplicates. make it safe to run again from any point.",
  },
  {
    name: "principle-migrate-callers-then-delete-legacy-apis",
    kind: "principle",
    usage: "replacing an internal interface while old code still uses it, without keeping a compatibility layer",
    description:
      "Move every caller to the new API and remove the old one in the same wave. It fits when no outside users depend on the old API and the project can take a coordinated breaking change. You rarely type this command, because poteto-mode applies the rule when a task calls for it and you can steer a run by saying \"migrate callers then delete legacy APIs\".",
    example: "getUser is replaced by fetchAccount. move all the callers and remove getUser in this change.",
  },
  {
    name: "principle-separate-before-serializing-shared-state",
    kind: "principle",
    usage: "parallel agents or processes that might write to the same file, branch or key",
    description:
      "First remove the sharing: give each writer its own file, branch or key, and merge only when reading. Use a lock or a single writer only when one shared target is a true requirement. You rarely type this command, because poteto-mode applies the rule when a task calls for it and you can steer a run by saying \"separate before serializing shared state\".",
    example: "give each attempt its own worktree, no locks.",
  },
  {
    name: "principle-prove-it-works",
    kind: "principle",
    usage: "the moment before you call a task done, when a green build is not enough evidence",
    description:
      "Check the real thing: run the feature, read the stored value, inspect the diff. A successful compile, a cached result or an agent's own report does not count. You rarely type this command, because poteto-mode applies the rule when a task calls for it and you can steer a run by saying \"prove it works\".",
    example: "run the real import flow and show me the written records.",
  },
  {
    name: "principle-fix-root-causes",
    kind: "principle",
    usage: "debugging back to the first place the system went wrong, instead of guarding against the symptom",
    description:
      "Reproduce the bug, keep asking why until you reach a wrong decision in the code, then look for the same fault elsewhere. A guard counts as a fix only if the state it handles is legitimate. You rarely type this command, because poteto-mode applies the rule when a task calls for it and you can steer a run by saying \"fix root causes\".",
    example: "don't add a null check there. find out why the order has no customer in the first place.",
  },
  {
    name: "principle-sequence-verifiable-units",
    kind: "principle",
    usage: "multi-step work such as sweeps and migrations, split so each small step passes a check before the next begins",
    description:
      "Start from a known good state, make one change, run the check, then move on. Order commits so they prove the work, such as the failing test before the fix. You rarely type this command, because poteto-mode applies the rule when a task calls for it and you can steer a run by saying \"sequence work into verifiable units\".",
    example: "convert one package at a time and run its tests before you touch the next one.",
  },
  {
    name: "principle-test-behavior-not-implementation",
    kind: "principle",
    usage: "writing automated checks that fail when users would notice a break and survive a change to the internals",
    description:
      "Assert what users of the code can observe: return values, errors, saved state and effects on other systems. A good test fails when that behavior breaks and still passes when only the internals change. You rarely type this command, because poteto-mode applies the rule when a task calls for it and you can steer a run by saying \"test behavior, not implementation\".",
    example: "these tests assert which private helper was called. rewrite them to check the saved order.",
  },
  {
    name: "principle-explain-the-number",
    kind: "principle",
    usage: "a measurement or eval result you are about to trust, when you don't yet know what limits it",
    description:
      "Find what limits the result, and rule out that it measured something else, such as errors, cached work or noise. Decide before you run which result would change your mind. You rarely type this command, because poteto-mode applies the rule when a task calls for it and you can steer a run by saying \"explain the number\".",
    example: "the new prompt scores 12% better on the eval. what else could that be measuring?",
  },
  {
    name: "principle-guard-the-context-window",
    kind: "principle",
    usage: "large outputs and long files that are filling up the agent's working memory",
    description:
      "Send bulk reading to subagents and keep only summaries in the main thread, because an overfull context makes reasoning worse. Limit how many files each phase covers. You rarely type this command, because poteto-mode applies the rule when a task calls for it and you can steer a run by saying \"guard the context window\".",
    example: "don't paste all the logs in here. have subagents read them and bring back only what matters.",
  },
  {
    name: "principle-never-block-on-the-human",
    kind: "principle",
    usage: "reversible steps where the agent is tempted to stop and ask for permission",
    description:
      "Do the work, show the result and let the person correct it afterwards. Actions that can't be undone, such as a force-push, deleting production data or messaging someone outside, still need a yes. You rarely type this command, because poteto-mode applies the rule when a task calls for it and you can steer a run by saying \"never block on the human\".",
    example: "pick the option you think is best, build it, and tell me what you chose and what you rejected.",
  },
  {
    name: "principle-encode-lessons-in-structure",
    kind: "principle",
    usage: "the second time you give the same instruction, when a lint or script should replace it",
    description:
      "Turn a repeated rule into a lint, metadata flag, runtime check or script instead of more text. If it needs judgment and can't be automated, make the instruction more prominent and add an example of the mistake. You rarely type this command, because poteto-mode applies the rule when a task calls for it and you can steer a run by saying \"encode lessons in structure\".",
    example: "i keep telling you not to import from internal/. make the linter catch it.",
  },
] as const satisfies readonly SkillCard[];

export type DeckCard = (typeof DECK)[number];
export type SkillName = DeckCard["name"];

export function commandFor(name: SkillName, platform: Platform): string {
  return `${platform === "claude" ? "/" : "$"}pstack:${name}`;
}

export function sourceUrl(name: SkillName): string {
  return `https://github.com/cursor/plugins/tree/main/pstack/skills/${name}`;
}
