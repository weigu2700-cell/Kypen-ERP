![Kypen ERP](docs/assets/kypen.svg)

<h1 align="center">面向制造业的开源 ERP</h1>

<p align="center">让计划员和 AI 智能体一起核对物料、评估交期、调整生产计划。</p>

<p align="center">
  <a href="README.md">English</a> · <strong>简体中文</strong>
  <br>
  <a href="#产品方向">产品方向</a> · <a href="#快速开始">快速开始</a> · <a href="#开发指南">开发指南</a> · <a href="https://github.com/weigu2700-cell/Kypen-ERP/issues">反馈与讨论</a>
</p>

**Kypen ERP 是 [原点智造（Origin ERP）](https://github.com/weigu2700-cell/ORIGIN-ERP-BackEnd) 的下一代产品。** 我们希望把客户订单、物料库存和车间工单串起来，让计划员在交期发生变化时，看清哪些订单受影响、还有哪些选择，以及每个选择的代价。

> [!IMPORTANT]
> **项目处于早期开发阶段。** 目前可以在本地运行 NestJS 后端，查看请求日志和接口响应。制造业务模块、AI 智能体和 Web 界面尚未上线。

## 产品方向

**一批电机晚到三天，周五还能按时交货吗？**

假设两张工单共需 100 台电机，库存只有 60 台，剩下的 40 台要到周五才能入库。计划员得决定先做哪张工单。我们希望 Kypen 能帮他回答下面三个问题。

| 计划员关心的问题 | 智能体要做的工作 |
| --- | --- |
| 这 60 台都能用吗？ | 查库存预留和领料记录，算出每张工单实际可用的数量。 |
| 先做哪一单？ | 对照客户交期和产线空档，比较整单优先、分批生产两种方案的预计完工时间。 |
| 改了计划，谁会受影响？ | 列出需要调整的工单和交付日期，交给有权限的负责人确认。 |

这也是 Kypen 对**智能体原生 ERP** 的设计要求。每条建议都能追溯到原始单据，智能体执行操作时也要接受权限检查。关键变更须经人工确认，系统保留审批记录和变更前后的计划。

## 快速开始

需要 **Node.js 26.x** 和 **pnpm 12.31.0**。运行当前示例接口无需数据库或模型密钥。

```sh
git clone https://github.com/weigu2700-cell/Kypen-ERP.git
cd Kypen-ERP
pnpm install --frozen-lockfile
cp -n apps/server/.env.example apps/server/.env
pnpm --filter @kypen/server dev
```

在另一个终端请求示例接口。若修改过 [环境配置](apps/server/.env.example)，请使用对应的地址和端口。

```sh
curl http://127.0.0.1:3000/
```

默认返回以下内容。

```json
{"data":"Hello World!"}
```

## 开发指南

项目使用 pnpm 工作区和 Turborepo。要跟踪一次请求，可以从 [NestJS 与 Fastify 启动入口](apps/server/src/main.ts) 读起，接着看 [路由控制器](apps/server/src/app.controller.ts) 和 [HTTP 响应与异常处理](apps/server/src/common/http/)。

在仓库根目录运行以下命令。

| 命令 | 用途 |
| --- | --- |
| `pnpm typecheck` | 检查 TypeScript 类型 |
| `pnpm test` | 运行 Vitest 单元测试 |
| `pnpm --filter @kypen/server test:e2e` | 运行后端端到端测试 |
| `pnpm build` | 构建工作区项目 |

<details>
<summary>PR 模板（展开后复制到 PR 描述中）</summary>

```markdown
## 变更背景

这个功能解决什么业务问题？

## 技术方案

采用什么方案？为什么选择它？

## 主要变更

- ...
- ...

## 测试验证

- [ ] 类型检查
- [ ] 单元测试
- [ ] E2E 测试

## 影响范围

- 是否影响现有接口？
- 是否涉及数据库迁移？
- 是否需要修改环境变量？
- 是否存在兼容性风险？
```

</details>

## 参与项目

- **分享业务场景** · 在 [Issues](https://github.com/weigu2700-cell/Kypen-ERP/issues) 里描述一次真实的插单、缺料或交期变更。你当时查了哪些单据？最后谁做了决定？请隐去客户、价格和订单编号等敏感信息。
- **报告问题或贡献代码** · 提交问题时附上复现步骤、预期结果和实际结果。提交 Pull Request 时说明改动原因和验证方式。

## 许可证

Kypen ERP 采用 [Apache 许可证 2.0 版](LICENSE)（`Apache-2.0`）。
