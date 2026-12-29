@AGENTS.md

Before any task that changes files, read and follow `.agents/worktree.md`: work in a temporary git worktree, keep `local` synced with the latest `origin/local`, merge to `local`, delete the worktree once merged, leave the main checkout on `local`, never push, and update `HANDOFF.md`.
