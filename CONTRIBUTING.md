# 参与开发

本仓库维护后端无关的 `@admin9-labs/admin9-ui` Vue 组件包。公共能力应是能够跨应用复用、并补充 Arco Design Vue 通用场景的组件；具体 API、认证、路由、状态、权限和业务字段留在使用组件库的应用中。

## 开发环境

仓库开发与 CI 使用 Node 24 和 pnpm 10.5.2。这是仓库工具链基线，不是 npm 包使用者的运行时限制。

```bash
corepack pnpm@10.5.2 install --frozen-lockfile
```

## 日常检查

开发过程中只运行与改动范围相关的检查，例如：

```bash
corepack pnpm@10.5.2 exec vitest run tests/file-picker.spec.ts
corepack pnpm@10.5.2 run type:check
corepack pnpm@10.5.2 run lint
corepack pnpm@10.5.2 run changelog:check
```

`corepack pnpm@10.5.2 run acceptance:dev` 启动使用 fake service 的浏览器验收应用。它只验证组件交互与样式，不代表真实业务应用或后端验收。修改组件引用的外部 Props/类型声明后应重启验收服务并重新加载页面，避免 Vite 的旧类型编译缓存影响结果。

文件上传验收可使用文件名前缀 `unsupported-format` 触发格式拒绝，`temporary-failure` 触发首次失败、重试成功；类型不在允许集合内时触发类型拒绝。这些约定仅用于 fake service。

公共 API、可观察行为或升级要求发生变化时，同步更新组件文档和 `CHANGELOG.md` 的 `Unreleased` 章节。纯内部重构、测试和发布流程调整不写入面向使用者的 CHANGELOG。

## 候选验证

提交发布候选前可在改动冻结后运行一次完整门禁以提前发现问题；发布权威证据仍是对应提交的 `main` CI：

```bash
corepack pnpm@10.5.2 run release:check
```

该命令包含 CHANGELOG 校验、类型检查、lint、组件测试、验收应用构建和真实 tarball 隔离消费验证。输入未变化时不要重复执行完整门禁；GitHub Actions 是 pull request、`main` push 和发布的最终质量结论。

发布操作见 [RELEASING.md](./RELEASING.md)。

### vue-i18n 消费兼容性

调整 `vue-i18n` 的 peer 版本范围、组件与宿主的国际化接入方式或依赖 `vue-i18n` 的公开类型时，用同一份 tarball 分别验证 v9 和 v11。仅修改翻译文案时，检查中英文显示和语言切换即可。

2026-11-26 在两个隔离的消费应用中验证了同一份本地 tarball。两组均使用 Vue 3.5.18、Arco Design Vue 2.57.0 和 TypeScript 4.9.5，分别安装 vue-i18n 9.14.5、11.4.23。两组的严格 peer 安装、`smoke`、`typecheck` 和生产 `build` 均通过。

组件使用宿主 Composition API 的 `useI18n().t`；图片预览还读取响应式 `locale.value`。消费夹具在同一挂载实例上切换 `en-US → zh-CN → en-US`，检查 `AChatMessageList` 的空状态和 `ATiptapEditor` 字数提示中的 `count`、`limit`。常规发布门禁使用夹具锁定的 v9 基线；复验 v11 时，在夹具的临时副本中安装相应版本和待测 tarball，并运行相同的三个脚本。

## 全组件契约验收

启动验收应用后打开 `http://127.0.0.1:4174/?audit=1`。此页面集中覆盖十一个组件，可切换 Arco 尺寸、中英文、明暗主题、Form 禁用、只读、窄容器和 fake service 状态。聊天滚动与流式性能场景仍在 `?component=chat`，富文本深度场景在 `?component=tiptap-editor`。

布局或交互改动需在真实浏览器中复验受影响的场景。验收应用构建和 `happy-dom` 单测不能替代这一步。

- 布局改动：在常规和窄容器下检查换行、遮挡、溢出及关键操作是否可用。
- 交互改动：走通受影响的操作，按需检查取消、禁用、只读或失败重试后的状态。
- 例如，改动富文本工具栏挂载方式时，打开 `?component=tiptap-editor&layout=compact&toolbar=external`，调整宽度并切换「外置工具栏」，检查切换前后的选区、格式操作和撤销。

交付时说明验收入口、关键操作和结果，标明未验证项；涉及布局变化时附关键状态截图。

真实 Arco 集成回归位于 `tests/arco-integration.spec.ts`。底层组件测试桩必须使用当前 Arco 的真实 Props/Events 接口；公开类型必须同时在隔离 tarball 夹具中验证。审查台账位于 `docs/reviews/component-library-audit.md`，不包含在发布包中。
