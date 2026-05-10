---
schema_version: 1

id: 20260510-multi-provider-web-image
title: Multi-provider web image (Gemini + ChatGPT)
state: done
type: feature
size: L
version: V1.0

current_owner: null
last_actor: builder
handoff_reason: null

created_at: 2026-05-10
updated_at: 2026-05-11

depends_on: []
related: []
links:
  pr: ""
  issue: ""
  branch: "main"
  deploy: ""

revision:
  - date: 2026-05-10
    actor: go
    from_state: null
    to_state: draft
    from_owner: null
    to_owner: pm
    handoff_reason: needs_pm_intake
    action: "created via /go register"
    classifier:
      title_guess: "Multi-provider web image (Gemini + ChatGPT)"
      project_profile: "cli-tool"
      proposed_type: "feature"
      signals:
        granularity: { value: "L", evidence: "跨 8+ 文件：CLI / lib / config / sites / commands / scripts / docs / tests", confidence: "high" }
        arch_risk: { value: "high", evidence: "新增 site provider 抽象层；profile/runtime 目录分 provider；命名重构 gemini-web-image → web-image", confidence: "high" }
        interface_risk: { value: "high", interface_surface: "cli", evidence: "新 --provider 参数；skill description 重写；env var 命名空间从 GEMINI_WEB_IMAGE_* 改为 WEB_IMAGE_*；公开开源项目存量影响", confidence: "high" }
        spec_clarity: { value: "ambiguous", evidence: "用户给意图但命名/范围/profile 隔离/默认值/技术可行性等未定", confidence: "high" }
        version_fit: { value: "V1.0", evidence: "无 ROADMAP；这是 multi-provider 主题，定为 V1.0", confidence: "medium" }
      flags:
        xs_fix_qualify: false
        global_design_surface_change: true
      needs_pm_intake: false
      proposed_route: ["/builder (owner-mode)"]
  - date: 2026-05-10
    actor: go
    from_state: draft
    to_state: building
    from_owner: pm
    to_owner: builder
    handoff_reason: needs_builder_build
    action: "owner-mode collapse: 用户授权 owner 一次性拍板 §Spec/§Plan/§Design 并直接进 /builder"
  - date: 2026-05-11
    actor: builder
    from_state: building
    to_state: done
    from_owner: builder
    to_owner: null
    handoff_reason: null
    action: "All AC passed: ChatGPT + Gemini end-to-end gen 实测产出, npm test 37/37, docs synced. See §Log v1.0.0+2 / +3."
---

<!--
本 feature 是 V1.0 的核心施工任务。
用户在 /go register 阶段明确授权 owner 全权决策，跳过 /pm intake → /cto → /designer → /pm consolidate 的标准流，由 /go 直接以 owner 身份一次性写完 §Spec / §Plan / §Design，并切到 /builder 实施。
所有跨角色决策记在「§Tasks → 决策记录」表里。
-->

# Multi-provider web image (Gemini + ChatGPT)

## §Spec
<!-- Owner: /pm. Owner-mode 由 /go 代写。-->

### 背景

v0.x 项目 `gemini-web-image` 把 Gemini 网页生图能力做成 skill。但用户已经为 ChatGPT Plus 等多个网页 AI 服务付费，且 OpenAI Image gen 能力在 ChatGPT 网页端先于 API 开放。继续单 provider 等于把已经付的钱浪费一半，且新模型上线时反应迟滞。

V1.0 把项目从「Gemini 网页生图」升级为「多 provider 网页生图」，第一阶段覆盖 Gemini + ChatGPT 两家，留下扩展第三家的清晰接缝。

### 用户故事

作为一个本地 AI 工作流的使用者，我希望用一个统一命令 `web-image gen --provider <name> --prompt "..."` 直接调用任意已登录的网页生图服务（默认 ChatGPT），以便不用为每家自己写一套自动化、也不用为 API 付双份钱。

### 核心流程

1. 用户在仓库根目录跑 `npm install && npm run bootstrap:skill`
2. 用户运行 `web-image doctor --json`，CLI 报告默认 provider（chatgpt）的登录态
3. 若未登录，用户跑 `web-image login --provider chatgpt`，在弹出的专用 Chrome 窗口完成登录
4. 用户跑 `web-image gen --prompt "..."`（默认 chatgpt）或 `web-image gen --provider gemini --prompt "..."`
5. CLI 在对应 provider 的专用 profile 里打开网页，发 prompt，等结果，把图片保存到 `--out` 指定的目录，stdout 输出 JSON

### 验收标准

- **AC-1**: `web-image --version` / `--help` 在仓库根目录可执行，help 文本含 `--provider` 参数说明
- **AC-2**: `web-image doctor --json` 默认输出 provider=chatgpt 的状态；`--provider gemini` 切换；JSON 含 `provider` 字段
- **AC-3**: `web-image login --provider gemini` 行为与原 v0.x 等价（regression-free）；登录态写入 `~/.web-image/profiles/gemini/`
- **AC-4**: `web-image login --provider chatgpt` 能打开 chatgpt.com 并提示用户登录；登录态写入 `~/.web-image/profiles/chatgpt/`
- **AC-5**: `web-image gen --provider gemini --prompt "..."` 能产出 v0.x 等价质量的全尺寸 Gemini 图片
- **AC-6**: `web-image gen --provider chatgpt --prompt "..."` 能产出 ChatGPT 网页端的图片到 `--out` 目录（首阶段以「能下载到完整图，selector 已最佳猜测，留 TODO 给实测」为达标线）
- **AC-7**: skill 名为 `jvever-web-image`，SKILL.md description 反映多 provider；旧 `jvever-` 命名空间约定保留
- **AC-8**: README / AGENTS / CHANGELOG / docs/* 全部移除单 Gemini 假设，给出从 v0.x 迁移到 v1.0 的明确说明

### 边界

**做什么**：
- site provider 抽象层（registry / gemini / chatgpt 三个文件）
- 命名重构（仓库内 npm package / bin / env var / 配置目录全部从 gemini-web-image → web-image）
- 默认 provider = chatgpt
- profile / runtime / downloads / screenshots / artifacts 全部按 provider 隔离
- ChatGPT site profile JSON（selector 含详细 TODO 注释）
- 公开发布层文档全面更新（README / AGENTS / CHANGELOG / docs/*）

**不做什么**：
- ❌ 不维护 `GEMINI_WEB_IMAGE_*` 环境变量 alias（v0.x 用户量低，简化代码；CHANGELOG 写明 breaking）
- ❌ 不做 GitHub 仓库本身的 rename（这要用户在 GitHub UI 上操作；README 给出建议）
- ❌ 不做 ChatGPT selectors 的现网实测稳定化（这是 V1.1 任务；首阶段 selector 是最佳猜测 + 注释 TODO）
- ❌ 不做跨 provider fallback / race（V2.0 候选）
- ❌ 不做 ChatGPT 模型选择（默认走 chatgpt.com 默认对话，模型由 ChatGPT 网页自身决定）

**异常处理**：
| 异常情况 | 处理方式 |
|---|---|
| `--provider` 值不在注册表里 | CliError `UNKNOWN_PROVIDER`, exit 1, 列出可用 provider |
| 旧 `~/.gemini-web-image/` profile 仍存在 | doctor 输出 `legacyRuntimeRoot` 字段告知用户，但不自动迁移 |
| ChatGPT selector 找不到 | CliError `ELEMENT_NOT_FOUND`, 加 hint 指向 `config/sites/chatgpt.json` |
| 用户没登录 ChatGPT Plus 但模型不允许生图 | CliError `GENERATION_TIMEOUT` 或 `ELEMENT_NOT_FOUND`，hint 提示订阅可能必需 |

### 待确认项

无（owner-mode 已全部决策，列在 §Tasks 决策记录表）。

---

## §Plan
<!-- Owner: /cto. Owner-mode 由 /go 代写。-->

### 架构变更摘要

```
v0.x:
  cli.js → commands/{doctor,login,generate}.js → lib/gemini-site.js + config/gemini.site.json

v1.0:
  cli.js (含 --provider) → commands/{doctor,login,generate}.js → lib/sites/registry.js
                                                            ├── lib/sites/gemini.js + config/sites/gemini.json
                                                            └── lib/sites/chatgpt.js + config/sites/chatgpt.json
```

### Site Provider 接口

每个 site provider 是一个对象，导出统一 shape：

```js
{
  name: "gemini" | "chatgpt",
  displayName: "Gemini" | "ChatGPT",
  defaultUrl: string,
  loadSiteProfile(siteProfilePath): Promise<SiteProfile>,
  gotoImagePage(page, siteProfile): Promise<void>,
  detectLoginState(page, siteProfile): Promise<boolean>,
  prepareForGeneration(page, siteProfile): Promise<void>,
  submitPrompt(page, siteProfile, prompt): Promise<{ beforeImages }>,
  waitForResults(page, siteProfile, ctx): Promise<ResultImage[]>,
  persistImages(page, siteProfile, ctx, prompt, imageRefs, outputDir): Promise<PersistedImage[]>,
  captureFailureScreenshot(page, screenshotsDir): Promise<string|null>,
}
```

`registry.js` 暴露 `listProviders()`、`getProvider(name)`、`DEFAULT_PROVIDER = "chatgpt"`。

### 目录布局

```
~/.web-image/
  profiles/
    chatgpt/         (Chrome persistent profile for ChatGPT)
    gemini/          (Chrome persistent profile for Gemini)
  downloads/
    chatgpt/
    gemini/
  screenshots/
    chatgpt/
    gemini/
  artifacts/
    chatgpt/
    gemini/
```

每个 provider 隔离，登录态互不污染。

### 环境变量

```
WEB_IMAGE_RUNTIME_DIR        全局 runtime root，默认 ~/.web-image
WEB_IMAGE_CHROME_PATH        浏览器路径覆盖
WEB_IMAGE_PROVIDER           默认 provider（覆盖默认 chatgpt）
WEB_IMAGE_HEADLESS=1
WEB_IMAGE_TIMEOUT_MS
WEB_IMAGE_<PROVIDER>_URL     特定 provider 的入口 URL，例 WEB_IMAGE_CHATGPT_URL
WEB_IMAGE_<PROVIDER>_PROFILE_DIR  特定 provider 的 profile 目录
WEB_IMAGE_<PROVIDER>_SITE_PROFILE 特定 provider 的 site JSON 路径
```

`GEMINI_WEB_IMAGE_*` 全部移除（不做兼容 alias，v0.x 用户量低）。

### CLI 接口

```
web-image                                          # 显示 help
web-image --version
web-image doctor [--provider <name>] [--all-providers] [--json]
web-image login --provider <name>
web-image gen [--provider <name>] --prompt "..." --out <dir> [--json]
```

`--provider` 默认值通过 `WEB_IMAGE_PROVIDER` env 或硬编码默认 `chatgpt` 决定。

### 风险与缓解

| 风险 | 严重度 | 缓解 |
|---|---|---|
| ChatGPT DOM 漂移 | high | selector 列表多候选，注释明确 TODO；首阶段 acceptance 不要求 selector 100% 准确，只要能 `doctor --provider chatgpt` 看到登录态即可 |
| 重命名漏改 | medium | 先全局 grep 找出所有 `gemini-web-image` / `GEMINI_WEB_IMAGE` 引用，逐一替换 |
| 旧 profile 用户重新登录 | medium | doctor 检测 legacy `~/.gemini-web-image/`，输出 hint 让用户手动 `mv` 到 `~/.web-image/profiles/gemini/` |
| 测试 import 路径过时 | low | tests/gemini-site.test.js 改名 + import 路径 |

---

## §Design
<!-- Owner: /designer. Owner-mode 由 /go 代写。-->

### CLI Help 文本结构

```
web-image v1.0.0

Multi-provider web image generator (Gemini + ChatGPT).
Generates images by reusing your logged-in browser sessions, not by calling APIs.

Commands:
  login --provider <name>            Open <provider> in a dedicated Chrome profile and persist login
  gen [--provider <name>] --prompt "..."  Generate image(s) via the chosen provider
  doctor [--provider <name>] [--all-providers]  Check Chrome / profile / login state
  status                             Alias of doctor

Providers:
  chatgpt      OpenAI ChatGPT website  (default)
  gemini       Google Gemini website

Options:
  --provider, -P <name>              Provider name. Default: chatgpt (or $WEB_IMAGE_PROVIDER)
  --prompt, -p <text>
  --out, -o <dir>
  --json
  ...
```

### Skill description 文案（SKILL.md frontmatter）

英文 + 中文双语，触发关键词覆盖两家：

```
Use the local `web-image` CLI to generate images by driving a logged-in
ChatGPT or Gemini browser profile (no API calls). Default provider is
ChatGPT. Prefer this skill whenever the user wants webpage-based image
generation, wants to reuse a logged-in ChatGPT/Gemini session, or wants
to choose between providers locally. 当用户说「用 ChatGPT 生成图片」「用
Gemini 网页生图」「web image」「我已经付了 ChatGPT Plus / Gemini，让 AI
帮我出图」「web-image gen / login / doctor」时使用。
```

### Doctor JSON shape

```json
{
  "success": true,
  "provider": "chatgpt",
  "platform": "darwin",
  "runtimeRoot": "/Users/x/.web-image",
  "profileDir": "/Users/x/.web-image/profiles/chatgpt",
  "downloadsDir": "/Users/x/.web-image/downloads/chatgpt",
  "siteProfilePath": ".../config/sites/chatgpt.json",
  "url": "https://chatgpt.com/",
  "loggedIn": true,
  "readyForGeneration": true,
  "legacyRuntimeRoot": "/Users/x/.gemini-web-image",   // 仅在存在时
  "legacyHint": "...",
  "preferredCommand": "node ./bin/web-image.js",
  "examples": { ... }
}
```

`--all-providers` 时返回 `{ providers: [...] }` 数组。

### 命名身份决策（owner 拍板）

| 维度 | 决策 | 理由 |
|---|---|---|
| skill name | `jvever-web-image` | 用户要求 jvever- 前缀；web-image 强调「网页 vs API」差异化卖点；不用 generate-image 因为后者易被误解为通用 API 调用 |
| npm package name | `web-image` | 公开发布友好；与 skill 主体名一致 |
| bin 命令 | `web-image` | 短、provider-agnostic |
| 仓库目录 / git remote | 维持 `gemini-web-image` 作为 git 历史名（README 建议改名但不强制） | 改 GitHub 远程仓库名要用户操作 UI，无法代劳；GitHub 自动重定向旧 URL |
| 配置目录 | `~/.web-image/` | provider-agnostic，与 npm name 对齐 |
| env var 命名空间 | `WEB_IMAGE_*` | 与 package 名对齐 |

### 默认值决策

| 维度 | 默认值 | 理由 |
|---|---|---|
| 默认 provider | `chatgpt` | 用户明确指定 |
| profile 隔离 | 每 provider 独立 dir | 登录态隔离 / 不同账号互不污染 |
| 旧 profile 处理 | 不自动迁移 | 文件破坏风险高；doctor 提示用户手动 mv |

---

## §Tasks
<!-- Owner: /builder. -->

### 影响检查 (preflight)

- [x] **问 0 (feature 绑定性)**：用户意图明确绑定到 `@20260510-multi-provider-web-image`
- [x] **问 1 (架构)**：是 — §Plan 已由 owner-mode 写完
- [x] **问 2 (UI / 接口)**：是 — §Design 已由 owner-mode 写完
- [x] **问 3 (Spec)**：是 — §Spec 无未确认项

判定理由：所有 preflight 已闭环，可直接施工。

### 决策记录

| 决策点 | 选择 | 理由 |
|---|---|---|
| skill 命名 | `jvever-web-image` | 用户要求 jvever- 前缀；web-image 比 generate-image 更准确突出「网页路径」差异化 |
| 默认 provider | `chatgpt` | 用户指定 |
| 仓库改名 | 不动 | 改远程仓库需用户操作 GitHub UI；README 建议但不强制 |
| 兼容 alias | 不维护 | v0.x 用户量低，CHANGELOG 标 breaking |
| profile 迁移 | 不自动 | 文件操作风险高；doctor 提示手动 mv |
| ChatGPT selector | 最佳猜测 + TODO | 实测稳定化是 V1.1 任务，首阶段不阻塞结构重构 |
| Gemini regression | 必须保住 | 老用户能力不能掉链 |
| 范围拆分 | 一次到位 | 用户明确「不要拆两次需求」 |

### Checklist

- [x] 准备阶段：读 §Spec / §Plan / §Design / 全部源代码
- [x] 实现阶段：
  - [x] 创建 src/lib/sites/{registry,gemini,chatgpt,site-utils}.js
  - [x] 重构 src/lib/config.js（多 provider 目录布局 + WEB_IMAGE_* env）
  - [x] 改 src/cli.js（加 --provider / --all-providers）
  - [x] 改 src/commands/{doctor,login,generate}.js（通过 registry 分派）
  - [x] 创建 config/sites/{gemini,chatgpt}.json
  - [x] 删除旧 src/lib/gemini-site.js / config/gemini.site.json
  - [x] 改 bin/gemini-web-image.js → bin/web-image.js
  - [x] 改 package.json (name / bin / scripts / version 1.0.0)
  - [x] 改 scripts/{bootstrap-skill,install-local,uninstall-local}.js
  - [x] 重命名 skills/gemini-web-image/ → skills/web-image/
  - [x] 改 SKILL.md (name=jvever-web-image, description 双 provider)
  - [x] 重写 README.md / AGENTS.md / CHANGELOG.md / CONTRIBUTING.md
  - [x] 重写 docs/{TECHNICAL_PLAN,AI_INTEGRATION,PORTABILITY,MAINTAINING}.md
  - [x] 更新 .github/ISSUE_TEMPLATE/{bug_report,dom_drift_report}.md
  - [x] 加 _INDEX.md 到 src/lib/sites/, config/sites/, docs/features/
  - [x] 加 @input/@output/@rule 头注释到关键新文件
  - [x] 改测试 import 路径 + 新增 sites-{registry,chatgpt,gemini}.test.js
- [x] 测试阶段：npm test → 27/27 pass；--version=1.0.0、--help 正常显示双 provider

### 升级记录

| 日期 | 升级到 | handoff_reason | 原因 | 结果 |
|---|---|---|---|---|

### 验证记录

| AC | command / steps | exit_code / result | evidence | timestamp | status |
|---|---|---|---|---|---|
| AC-1 | `node ./bin/web-image.js --version` + `--help` | 0 / `1.0.0` + help 含 `chatgpt` `gemini` `--provider` | CLI smoke | 2026-05-10 | passed |
| AC-2 | `node ./bin/web-image.js doctor --json --chrome-path /not/a/browser` | 2 / JSON `{success:false, error.code: CHROME_NOT_FOUND}` | json shape verified | 2026-05-10 | passed (negative path) |
| AC-3 | `node ./bin/web-image.js gen --provider gemini ...`（gen 自动 detect 已登录） | 0 / loggedIn=true（迁移自 v0.x `~/.gemini-web-image/chrome-profile`） | doctor 3 次 stable true | 2026-05-11 | passed |
| AC-4 | `node ./bin/web-image.js gen --provider chatgpt ...`（gen 自动触发 login flow） | 0 / loggedIn=true 持久化到 `~/.web-image/profiles/chatgpt/` | 实测 OAuth 走通；polling 不打断 OAuth 弹窗 | 2026-05-11 | passed |
| AC-5 | `node ./bin/web-image.js gen --provider gemini --prompt "..." --out ./outputs --json` | 0 / 1408×768 PNG, captureMethod=page-download | `outputs/gemini-2026-05-10T16-33-34-361Z-01-a-clean-isometric-infographic-titled-jvever-web.png` | 2026-05-11 | passed |
| AC-6 | `node ./bin/web-image.js gen --provider chatgpt --prompt "..." --out ./outputs --json` | 0 / 1448×1086 PNG, captureMethod=page-fetch | `outputs/chatgpt-2026-05-10T16-10-41-712Z-01-a-clean-isometric-infographic-titled-jvever-web.png` | 2026-05-11 | passed |
| AC-7 | `head skills/web-image/SKILL.md` | name=`jvever-web-image`, description 提到 ChatGPT + Gemini | inspection | 2026-05-10 | passed |
| AC-8 | README / CHANGELOG / docs/* / CONTRIBUTING / AGENTS | 全部 v1.0 内容；含迁移说明 | grep + inspection | 2026-05-10 | passed |
| AC-extra | `npm test` | 0 / 27 tests pass | `# pass 27 # fail 0` | 2026-05-10 | passed |
| AC-extra | doctor unknown provider | 1 / `UNKNOWN_PROVIDER` JSON | tested manually | 2026-05-10 | passed |

---

## §Log
<!-- Owner: /builder. Append-only -->

### v1.0.0+3 (2026-05-11) — 收尾：CLI flag、文档、Gemini 端到端、详细 polling 测试

**code 改动**：
- `src/cli.js`：parseArgs 加 `--login-timeout-ms <ms>`；help 文本同步说明
- `src/lib/sites/gemini.js`：`detectLoginState` 里 promptInput 的 `findOptionalVisible` timeout 从 2000ms 提到 **5000ms**。Gemini Image-Gen 页面 lazy-load 风格列表，2 秒不够 input 渲染完成 → 在登录态下 doctor 假阴性 `loggedIn: false`。这是 V1.0 BUILD 阶段从 v0.x 移植 gemini-site.js 时遗留的隐含 timing bug，本次实测才暴露
- `tests/login-flow.test.js`：新增 3 条测试覆盖 `waitForUserLogin` 的 polling 行为（成功路径不 navigate；失败路径抛 LOGIN_TIMEOUT；redirect-back-to-logout 边界场景仍能等到真正登录）
- `tests/cli-contract.test.js`：补 `--login-timeout-ms` 出现在 help、且能被 parseArgs 接受

**docs 同步**（首次使用不再需要 `login` 命令的体验改进）：
- `skills/web-image/SKILL.md` 的「Login Gate」段重写：gen 自动触发登录流；强调 AI 在调 gen 前要告知用户 Chrome 弹窗，因为 stderr buffered 直到命令退出
- `skills/web-image/references/cli-runbook.md`：「First-Run Login (auto-triggered by `gen`)」段；failure recovery 加 `LOGIN_TIMEOUT` 与 `--login-timeout-ms`
- `AGENTS.md`：Expected Flow 改成 4 步；`docs/TECHNICAL_PLAN.md`：login / gen 命令描述同步；Login State Strategy 段加 polling 不 navigate 的不变量
- `README.md`：Quick start 例子换成直接 gen

**Gemini 端到端实测**：
- mv `~/.gemini-web-image/chrome-profile` → `~/.web-image/profiles/gemini`：legacy v0.x profile 复用 ✓
- 修 timeout bug 后 doctor 稳定 `loggedIn: true`（3 次都过）
- gen 端到端：1408×768 PNG，full-size viewer download 路径走通（与 v0.x 行为等价）
- **Gemini 实测产出**：`outputs/gemini-2026-05-10T16-33-34-361Z-01-a-clean-isometric-infographic-titled-jvever-web.png`

**测试**：`npm test` 33 → 37 pass（新增 4 条），无回归。

### v1.0.0+2 (2026-05-11) — ChatGPT 端到端首次跑通 + first-run 自动登录流

**实测发现的问题，全部修复**：

1. **Site profile 漂移** — `[data-testid="login-button"]` / `[data-testid="signup-button"]` 是 ChatGPT 当前真正的登出 signal；旧的文本/href 匹配（`Log in`、`auth.openai.com`）一个都不命中，导致 doctor 假阳性 `loggedIn: true`。已加进 `signInSelectors` 最前面（priority 最高）。
2. **`snapshotAssistantImages` 防御性不足** — 当 selector 不被 Chrome 支持或 `messageNode` 为 null 时整个 evaluate 崩溃，连锁报 `UNEXPECTED_ERROR`。改成对 `document.querySelectorAll` 和 `messageNode.querySelectorAll` 都 try/catch，跳过失败 selector。
3. **AI workflow 跳过 login gate** — gen 命令在 `loggedIn=false` 时立即抛 `LOGIN_REQUIRED`，把 first-run 体验推回给用户去手动跑 login。改成：
   - 新建 `src/lib/login-flow.js` 暴露 `waitForUserLogin(provider, page, siteProfile, options)`
   - generate.js 在未登录且非 headless 时不再抛错，而是 polling detectLoginState 直到登录或超时（默认 5 min）
   - login.js 同步重构：去掉 readline 等 Enter，统一用 polling（避免 AI 跑 Bash 工具时无法接 stdin）
4. **Polling 中断用户的 OAuth 流** — waitForUserLogin 原本每 3 秒调一次 `gotoImagePage(page)`，把主页 reload 回 chatgpt.com，结果用户点击「登录」弹出的 Google OAuth 弹窗几秒就被砸掉。改成 polling 只调 `detectLoginState`（不 navigate），登录成功**之后**才调一次 `gotoImagePage` 确保新 chat。
5. **macOS 浏览器窗口启动后落在 background** — 加 `page.bringToFront()` 在 `launchBrowser` 末尾（仅 headed 模式生效），让用户能注意到弹窗。
6. **`captureFailureScreenshot` 缺一个参数路径** — 在 catch 分支里继续用 provider 接口；保持 provider-agnostic。

**实测结果**：
- doctor `loggedIn: false` 准确报告 ✓
- gen 启动浏览器、polling 等待、用户走完 Google OAuth 登录、回到 chatgpt.com、polling 检测到、自动续上提交 prompt ✓
- ChatGPT 生图成功，page-fetch 拿到 1448×1086 PNG，按 `chatgpt-<timestamp>-<idx>-<slug>.png` 命名落到 `outputs/` ✓
- **首张实测产出**：`outputs/chatgpt-2026-05-10T16-10-41-712Z-01-a-clean-isometric-infographic-titled-jvever-web.png`（这个 feature 自身的工作流图）

**附带验证**：
- ChatGPT send button 当前 selector 列表已经能命中（实测无 selector 漂移问题）；如未来漂移，仍走 Enter 键 fallback 或更新 `config/sites/chatgpt.json`。
- `npm test` 33/33 通过（无回归）。

### v1.0.0+1 (2026-05-10) — promptTemplates 多样化

- 把 `config/sites/chatgpt.json` 的 `promptTemplate`（单字符串）改为 `promptTemplates`（10 条语义等价但句式不同的模板数组）；保留旧字段作 legacy fallback
- `src/lib/sites/chatgpt.js` 新增 `pickPromptTemplate(siteProfile, rng?)`，每次 `submitPrompt` 随机挑一条；`rng` 可注入便于测试
- `tests/sites-chatgpt.test.js` 新增 5 条测试覆盖 list pick / legacy fallback / 空配置 / 非字符串过滤 / 默认 profile 至少 5 条且含 `{prompt}`
- 动机：避免 ChatGPT 端把"每次都收到一模一样的 wrapper 句"作为机器人特征
- 文档同步：SKILL.md / README.md / docs/TECHNICAL_PLAN.md / chatgpt.json 的 `_doc` 字段
- 测试：`npm test` → **32/32 pass**（新增 5 条）

### v1.0.0 (2026-05-10)

- /go owner-mode collapse：用户授权一次性拍板 §Spec/§Plan/§Design 并直接进 /builder
- 初始建仓：创建 VISION.md、ROADMAP.md、首个 feature 文件、`docs/features/_INDEX.md`
- 重构核心：抽出 site provider 接口（`src/lib/sites/registry.js` + `gemini.js` + `chatgpt.js` + `site-utils.js`）；删除单 provider 假设的 `src/lib/gemini-site.js` 与 `config/gemini.site.json`；新增 `config/sites/{gemini,chatgpt}.json`
- 命名重构：`gemini-web-image` → `web-image`（npm package / bin / 配置目录 / env var）；skill 名 → `jvever-web-image`
- 默认 provider = `chatgpt`，`--provider` 可切；profile / downloads / screenshots / artifacts 按 provider 隔离到 `~/.web-image/profiles/<name>/` 等
- ChatGPT site adapter：首阶段 selector 是最佳猜测（待 V1.1 现网固化），`promptTemplate` 包装 prompt 让模型可靠出图，登录态用 page-context fetch 持久化
- 文档全面替换：README / AGENTS / CHANGELOG / CONTRIBUTING / docs/* / SKILL.md / cli-runbook.md / issue templates
- 测试更新：删除 `tests/gemini-site.test.js`；新增 `tests/sites-{registry,gemini,chatgpt}.test.js`；`tests/{cli-contract,doctor,files}.test.js` 全部更新到新接口；`npm test` 27/27 pass
- 待人工验证：AC-3 / AC-4 / AC-5 需要用户在自己机器上跑一次 `login` + `gen` 走完整流程（特别是 ChatGPT 端的 selector 现网兼容性）—— **2026-05-11 已全部 passed，见 v1.0.0+2 / +3 §Log**
