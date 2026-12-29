# Worktree workflow

Follow this for every task that changes files: feature, chore, bug, refactor, docs, anything. Questions that change nothing don't need a worktree.

- The main checkout always has `local` checked out, so the user sees the latest merged work there. Never leave it on another branch.
- Edit and commit only in task worktrees. In the main checkout, you only sync, merge finished tasks, install packages and write `HANDOFF.md`.
- The user may have uncommitted work in the main checkout. Never stash, commit, or discard it. If it blocks a merge, stop and ask.
- Delete each task worktree and its branch as soon as the task is merged. Keep no other worktrees, and never create one for `local`.
- Never push, and never merge into `main`. The user does both by hand.
- All finished work lands on the `local` branch.
- `local` must always contain the very latest `origin/local`. Sync far more often than feels necessary (see Sync).

## 1. Set up

Run from anywhere in the repo. It is safe to repeat.

```bash
ROOT=$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")
WT="$ROOT.worktrees"
git -C "$ROOT" fetch origin --prune
if ! git -C "$ROOT" show-ref --verify --quiet refs/heads/local; then
  git -C "$ROOT" branch local origin/local 2>/dev/null || git -C "$ROOT" branch local main
fi
[ "$(git -C "$ROOT" branch --show-current)" = local ] || git -C "$ROOT" switch local
```

If `switch` refuses because of uncommitted work, stop and ask the user. Otherwise run Sync, then create the task worktree from the fresh `local`.

### Sync

```bash
git -C "$ROOT" fetch origin --prune
if git -C "$ROOT" show-ref --verify --quiet refs/remotes/origin/local; then
  git -C "$ROOT" merge origin/local
fi
git -C "$ROOT" merge main
```

Then, inside each active task worktree with its work committed, run `git merge local`.

Sync at all of these points:

- before creating any worktree
- after every commit on a task branch
- before starting a new step of a long task, and whenever another task lands on `local`
- right before merging a task to `local`, and again right after
- before writing `HANDOFF.md`

Fix conflicts as soon as a sync shows them. Always merge. Never rebase, reset, or force `local` to make it match. If `origin/local` does not exist yet, the user has not pushed it, so carry on from `local`. If a sync or merge changes `package-lock.json`, run `npm install` in `$ROOT` so the user's checkout still runs. If the fetch fails, tell the user that `local` may be behind and note it in `HANDOFF.md`.

### Task worktree

Create one temporary worktree per task, with a short slug:

```bash
git -C "$ROOT" worktree add -b task/<slug> "$WT/<slug>" local
ln -s "$ROOT/node_modules" "$WT/<slug>/node_modules"
```

If the task changes dependencies, remove the symlink and run `npm ci` in that worktree instead. Installing through the symlink would change the user's `node_modules`.

A worktree holds committed files only. If the task depends on uncommitted changes in the main checkout, tell the user before you start.

## 2. Run in parallel

Split the work into independent tasks and run as many worktrees at once as the machine can handle, one agent per worktree. Tasks that edit the same files, or that need each other's output, run one after another.

Work out the limit before each batch:

```bash
CPU=$(awk -v n="$(nproc)" '{print int((n - $1) / 4)}' /proc/loadavg)
RAM=$(awk '/MemAvailable/ {print int(($2 / 1048576 - 4) / 2)}' /proc/meminfo)
echo $(( CPU < RAM ? CPU : RAM ))
```

This allows 4 threads and 2 GB per worktree and keeps 4 GB free for the user. If the result is below 1, run one at a time. Check again before adding more, and start no new worktree while the result is 0 or less.

Give each dev server its own port, such as `npm run dev -- -p 3001`. Stop every server you started when its task ends.

## 3. Merge to `local`

Commit on the task branch. Then, in the task worktree:

1. Run Sync, including `git merge local` in this worktree, and fix the task's conflicts here instead of in the main checkout. Keep the intent of both sides. If the two sides truly contradict each other, ask the user.
2. Run `npm run build` and any check that covers the change. Fix failures before going on.
3. Run `git -C "$ROOT" merge --no-ff task/<slug>`. Merge one task at a time. If it conflicts because `local` moved, run `git -C "$ROOT" merge --abort` and go back to step 1.

After the merge succeeds, run Sync again, then clean up:

```bash
rm -f "$WT/<slug>/node_modules"
git -C "$ROOT" worktree remove "$WT/<slug>"
git -C "$ROOT" branch -d task/<slug>
git -C "$ROOT" worktree prune
rmdir "$WT" 2>/dev/null
git -C "$ROOT" worktree list
```

The list must show the main checkout on `local`, plus only the tasks still in progress. If you find an older worktree whose branch is already merged into `local` and has no uncommitted changes, remove it too.

If `worktree remove` or `branch -d` refuses, there is unsaved or unmerged work. Look at it, don't force it.

## 4. Hand off

After each merge, update `$ROOT/HANDOFF.md`. It is the user's to-do list for pushing. Git ignores it, so it never gets published. Add to what is there, and remove an item only when its merge commit is in both `origin/local` and `origin/main` (`git branch -r --contains <hash>`).

```markdown
# Handoff

## To push
- [ ] <what changed, in one line> (`task/<slug>`, merge commit <hash>)
  - Checked: <what you ran and the result>
  - Look at: <pages or behaviour to review, or manual steps such as env vars>

## How to push
- [ ] `npm run build`
- [ ] `git fetch . local:main`, which moves `main` up to `local` without switching branches
- [ ] `git push origin local main`

## Unfinished or blocked
- <task, its worktree path, and what it needs>
```

Finish by telling the user what landed on `local` and that `HANDOFF.md` is ready.
