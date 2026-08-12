import { defineConfig, configDefaults } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    // Worktrees for this repo live nested under .claude/worktrees/, which
    // vitest's default excludes don't know about — without this, running
    // tests from a checkout with a linked worktree present silently
    // double-runs every test (once per copy).
    exclude: [...configDefaults.exclude, '**/.claude/**'],
  },
});
