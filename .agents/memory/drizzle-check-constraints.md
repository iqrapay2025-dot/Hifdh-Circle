---
name: Drizzle check-constraint sync
description: A project-specific caution about Drizzle push and PostgreSQL CHECK constraints.
---

Do not assume a successful Drizzle push updated a changed PostgreSQL `CHECK` constraint. Inspect `pg_constraint` in the development database; if the definition remains stale, update the development schema through the supported database workflow, then publish so Replit can synchronize production.

**Why:** Drizzle Kit reported that changes were applied but left notification check constraints unchanged, which caused production writes using newly supported notification values to fail.

**How to apply:** After changing a check constraint in the Drizzle schema, compare the actual development constraint definition with the source before relying on Publish.
