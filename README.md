# Kypen ERP

English · [简体中文](README.zh-CN.md)

**Kypen is an agent-native ERP for manufacturers.** The goal is to help production planners and AI agents work together on orders, materials, and production schedules, with people in control of key decisions.

> **Early development.** You can run the backend locally today. Manufacturing workflows, AI agents, and the user interface are still in the design stage.

## What happens when a supplier is late?

A supplier moves a delivery from Tuesday to Friday. The planner needs to know which orders are at risk and what the factory can still build this week.

Here’s how we want Kypen to handle that decision.

1. **Trace the impact.** The agent checks available stock and material requirements to identify affected work orders and customer deadlines.
2. **Compare options.** It shows which jobs could move forward and how splitting a batch would affect delivery dates.
3. **Approve the change.** The planner reviews the trade-offs. Kypen applies only the approved changes and records who approved them and why.

This is what *agent-native* means for Kypen. An agent should follow the same business rules and permission checks as a person. A planner should be able to inspect the evidence behind a recommendation before it changes the schedule.

## Run the backend

Use Node.js 26.x and pnpm 12.31.0. From the repository root, run the following commands. Skip the copy step if you already have a local configuration.

```sh
pnpm install --frozen-lockfile
cp apps/server/.env.example apps/server/.env
pnpm --filter @kypen/server dev
```

In another terminal, check the sample endpoint with the default settings.

```sh
curl -i http://127.0.0.1:3000/
```

Look for HTTP 200 and `Hello World!` in the response. This confirms the server is running.

## Explore the code

- [Server](apps/server/src/) — NestJS and Fastify, with configuration validation and structured logging through Pino.
- [HTTP layer](apps/server/src/common/http/) — response contracts, exception mapping, and request IDs.
- [Shared TypeScript settings](packages/tsconfig/) — compiler settings for the pnpm workspace.

Run checks from the repository root.

```sh
pnpm typecheck
pnpm test
pnpm --filter @kypen/server test:e2e
```

## Share a manufacturing scenario

If you work in production planning, purchasing, or inventory management, open an issue with an anonymized example. What changed, what information did you need, and which decision required approval?

## License

Kypen ERP is licensed under the [Apache License, Version 2.0](LICENSE) (`Apache-2.0`).
