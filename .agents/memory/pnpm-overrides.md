---
name: PNPM override ownership
description: Where dependency overrides belong in this workspace and how to verify their lockfile effect.
---

Keep dependency overrides in `pnpm-workspace.yaml` alongside the workspace's existing override set. A root `package.json` `pnpm.overrides` entry can take precedence and cause `pnpm install` to discard the workspace overrides from the lockfile.

**Why:** During a security-blocked publish fix, placing a narrow override in the root manifest removed unrelated established overrides and reintroduced their vulnerable resolutions.

**How to apply:** Before changing transitive dependency resolution, inspect both root package configuration and `pnpm-workspace.yaml`. Add the override to the established source of truth, reinstall, and verify both the target dependency version and previously pinned resolutions in `pnpm-lock.yaml`.
