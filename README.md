![Kypen ERP](docs/assets/kypen.svg)

<h1 align="center">Open-source ERP for manufacturers</h1>

<p align="center">Production planners and AI agents working together on materials, delivery dates, and scheduling.</p>

<p align="center">
  <strong>English</strong> · <a href="README.zh-CN.md">简体中文</a>
  <br>
  <a href="#product-vision">Product vision</a> · <a href="#quickstart">Quickstart</a> · <a href="#development">Development</a> · <a href="https://github.com/weigu2700-cell/Kypen-ERP/issues">Issues</a>
</p>

**Kypen ERP is the next generation of [Origin ERP](https://github.com/weigu2700-cell/ORIGIN-ERP-BackEnd).** We’re building a way to trace customer orders through inventory and shop floor operations. When a delivery date slips, planners should be able to see which orders are at risk and what each scheduling option would cost.

> [!IMPORTANT]
> **Early development.** You can run the NestJS backend locally and inspect request logs and API responses. Manufacturing modules, AI agents, and the web interface are still in design.

## Product vision

**A shipment of motors is three days late. Can we still ship on Friday?**

Two work orders need 100 motors between them. There are 60 in stock, and the remaining 40 won’t arrive until Friday. Before deciding which job to run first, the planner needs answers to three questions. Here’s how we want Kypen to help.

| Planner’s question | What the agent would do |
| --- | --- |
| Can we use all 60 motors? | Check reservations and material issues to calculate how many motors are available for each job. |
| Which job should run first? | Use customer deadlines and open production slots to compare finish dates for two options, completing one order first or splitting the work into batches. |
| Who would be affected? | List the work orders and delivery dates that would change, then send the proposal to an authorized reviewer. |

This is what **agent-native ERP** means for Kypen. Planners should be able to trace recommendations back to source documents. Agents must pass permission checks, and critical changes require human approval. The audit trail should show who approved a change and how the schedule changed.

## Quickstart

Use **Node.js 26.x** and **pnpm 12.31.0**. The sample endpoint runs without a database or an AI provider key.

```sh
git clone https://github.com/weigu2700-cell/Kypen-ERP.git
cd Kypen-ERP
pnpm install --frozen-lockfile
cp -n apps/server/.env.example apps/server/.env
pnpm --filter @kypen/server dev
```

In a second terminal, call the sample endpoint. Adjust the host and port if you changed the [environment settings](apps/server/.env.example).

```sh
curl http://127.0.0.1:3000/
```

The default configuration returns the following JSON.

```json
{"data":"Hello World!"}
```

## Development

Kypen uses pnpm workspaces and Turborepo. To follow a request through the server, start with the [NestJS and Fastify entry point](apps/server/src/main.ts), then read the [route controller](apps/server/src/app.controller.ts) and [HTTP response and error handlers](apps/server/src/common/http/).

Run these commands from the repository root.

| Command | Purpose |
| --- | --- |
| `pnpm typecheck` | Check TypeScript types |
| `pnpm test` | Run unit tests with Vitest |
| `pnpm --filter @kypen/server test:e2e` | Run backend end-to-end tests |
| `pnpm build` | Build workspace projects |

<details>
<summary>Pull request template (expand and copy into your PR description)</summary>

```markdown
## Background

What business problem does this change solve?

## Technical approach

What approach did you take, and why?

## Key changes

- ...
- ...

## Testing

- [ ] Type checking
- [ ] Unit tests
- [ ] End-to-end tests

## Impact

- Does this change affect existing APIs?
- Does it require a database migration?
- Do any environment variables need to change?
- Are there any compatibility risks?
```

</details>

## Contributing

- **Share a workflow** · Describe a rush order, material shortage, or deadline change in [Issues](https://github.com/weigu2700-cell/Kypen-ERP/issues). Which records did you check? Who made the final call? Remove sensitive details such as customer names, prices, and order numbers.
- **Report a bug or contribute code** · Include steps to reproduce, expected behavior, and actual results in bug reports. For pull requests, explain why the change matters and how you tested it.

## License

Kypen ERP is licensed under the [Apache License, Version 2.0](LICENSE) (`Apache-2.0`).
