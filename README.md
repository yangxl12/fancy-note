# Fancy Note · 浮光

移动端优先、可安装的 PWA：待办、随手记、科学思维名言与 AI 助手。
零依赖、零构建，纯静态资源，直接跑在 GitHub Pages 上；所有数据保存在本机 IndexedDB，离线可用。

> 把念头留住，把事情做完。

## 亮点

- **待办**：快速添加（回车即存）、优先级、截止日期、标签、筛选（全部 / 未完成 / 今天 / 重要 / 已完成）、左滑完成与删除、撤销、进度环、本地持久化。
- **随手记**：全屏编辑器（支持 Markdown）、搜索高亮、标签、置顶、归档、回收站、长按多选批量整理。
- **每日一言**：65 条中英双语科学名言（科学方法 / 批判性思维 / 实验精神 / 理性决策 / 求知与好奇 / 概率与不确定性），每日自动更新、可换一条、收藏、分类浏览、搜索。
- **AI（DeepSeek）**：解读名言、润色笔记、提炼要点、生成待办建议（可一键加入待办）。流式输出、思考过程可折叠、错误分级提示、密钥安全说明。
- **PWA**：manifest + Service Worker 预缓存，离线可用；「我的 → 检查更新」按钮可检测并一键升级到最新版；支持安装到主屏幕与桌面快捷方式。
- **设计**：Editorial Ink 设计语言（暖白纸面 / 墨色文字 / 朱砂点缀 / 衬线标题），亮暗双主题、圆形揭示过渡、微交互、空状态插画、中英双语。

## 快速开始

需要 Node.js ≥ 18（仅用于本地服务器与脚本，应用本身没有运行时依赖）。

```bash
npm start            # 本地预览 http://localhost:5173
npm run check        # 自检：语法、导入导出、预缓存清单、i18n 键、版本一致性
npm run icons        # 重新生成 PWA 图标
npm run release 1.0.1 "更新说明"   # 发版：同步版本号 + 重建预缓存清单
```

> Service Worker 与「安装」能力要求 `http://localhost` 或 HTTPS。手机与电脑在同一局域网时，把 `localhost` 换成本机 IP 即可在手机上安装。

## 部署到 GitHub Pages

仓库已内置 `.github/workflows/deploy.yml`：

1. 推送到 GitHub，仓库名建议 `fancy-note`（与工作区同名）。
2. **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
3. 推送到 `main` 分支即自动发布，地址为 `https://<你的用户名>.github.io/fancy-note/`。

所有资源路径都是相对路径（`./`），因此放在任意子路径下都能正常工作。

### 发版与更新检测

```bash
npm run release 1.0.1 "修复若干问题"
git add -A && git commit -m "chore(release): v1.0.1"
git push origin main
```

发布后，已安装的客户端在「我的 → 检查更新」点击按钮即可：

1. 拉取 `version.json`（带时间戳，绕开 CDN 缓存）比对版本号；
2. 调用 `registration.update()` 拉取新的 Service Worker；
3. 点击「立即更新」后新 SW 接管并整页重载，界面提示「已是最新版本」或「发现新版本 x.y.z」。

## AI 配置

1. 到 [DeepSeek 开放平台](https://platform.deepseek.com/api_keys) 申请 API Key。
2. 打开「我的 → DeepSeek 配置」，粘贴密钥并保存，可点「测试连接」验证。

实现依据官方文档（<https://api-docs.deepseek.com>）：

- 接口：`POST https://api.deepseek.com/chat/completions`（OpenAI 兼容），浏览器直连，官方支持 CORS。
- 模型：`deepseek-flash`（默认，快而省）与 `deepseek-v4-pro`。
  旧的 `deepseek-chat` / `deepseek-reasoner` 已于 2026-07-24 弃用，因此不再使用。
- 思考模式：文档说明 `thinking` 省略时**默认开启**，所以应用默认显式发送 `{"type":"disabled"}` 以保证响应速度；可在设置里打开「深度思考」（`thinking.enabled` + `reasoning_effort: high`）。
- 流式：SSE，解析 `delta.content` / `delta.reasoning_content`，`data: [DONE]` 结束，末帧带 `usage`。
- 错误处理：401 密钥无效、402 余额不足、429 限流、400/422 参数问题、5xx 服务不可用、网络与超时、用户中断，分别给出对应提示。

**密钥安全**：密钥只写入本机浏览器的 `localStorage`（`fn.ai.key`），不经过任何第三方服务器，请求由浏览器直接发往 `api.deepseek.com`。备份导出不含密钥；请勿在公共设备上保存，也不要提交到代码仓库。

## 目录结构

```
├── index.html              入口（内联主题/语言初始化，避免闪烁）
├── manifest.webmanifest    PWA 清单（图标、快捷方式）
├── sw.js                   Service Worker：版本化预缓存、离线优先、用户触发更新
├── precache.js             预缓存清单（由脚本生成）
├── version.json            远端版本号（更新检测用，不进缓存）
├── css/
│   ├── tokens.css          设计令牌：色彩、字体、间距、圆角、动效曲线
│   ├── base.css            重置、排版、应用外壳、标题栏、底部导航
│   ├── components.css      按钮、卡片、抽屉、对话框、Toast、空状态、AI 组件
│   ├── views.css           四个页面的专属版式
│   └── motion.css          关键帧与列表过渡
├── js/
│   ├── app.js              启动、路由、返回键处理
│   ├── core/               db（IndexedDB）、repo（数据仓库）、i18n、theme、pwa、utils、dom、store
│   ├── ui/                 icons、sheet、dialog、toast、empty、tags、markdown、view
│   ├── features/           todos、notes、quotes、ai、settings
│   └── data/quotes.js      名言库（中英双语）
├── assets/icons/           应用图标（脚本生成）
└── scripts/                serve / check / gen-icons / gen-precache / release
```

## 数据与隐私

- 待办、笔记、收藏全部存放在本机 IndexedDB（库名 `fancy-note`），不联网、不上传。
- 「我的 → 导出备份 / 导入备份」可导出 JSON（不含 API Key），方便迁移与留档。
- 启动时会调用 `navigator.storage.persist()`，尽量避免系统清理缓存时丢失数据。

## 许可

MIT
