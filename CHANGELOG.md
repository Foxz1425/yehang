# 更新记录

格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循语义化版本。

## [0.1.0] - 2026-12-05

从夜航 2.0 的 `v2.0` 派生第一版可独立使用的模板。

### 新增

- 站点身份、导航、页脚、功能开关收进 `site.config.json`，运行时读取。
- Demo 模式 `YEHANG_DEMO=1`：十篇虚构文章、留言、友链，不连后台与数据库；示例媒体文章带单图与组图。
- 中英 README、配置 / 后台 / 字体文档、Issue 与 PR 模板、真实 Demo 截图。
- `sql/init.sql` + `npm run db:init`：建模板自己的 `yehang_*` 表，不碰 core 的表。
- `npm run font:check` 与 `npm run font:build -- --from-db`：按后台真实内容查缺字、重切字体；`--with-common` 供常用字兜底。
- 友链申请落 core 待审核；留言板按 `pages.slug='guestbook'` 查页面 id，不再写死任何生产 id。
- 点赞盐改由 `YEHANG_LIKE_SALT` 或 `data/like-salt` 提供，首次运行自动生成。
- 代码许可证改为 MIT；示例文章与界面文案单独保留版权。

### 变更

- 去掉对作者服务器私有路径的读取；数据库、AI Key、写入口令、运行时字体目录全部改由环境变量控制。
- 字体子集重建为 2,511 字 / 约 456KB；韩文单独一份，中文页只加载 1–2KB 的界面件。
- `npm start` 直接运行 standalone server（与 `output: standalone` 一致）。
- 页脚不再写死任何人的句子与海子引文；统计默认关闭。

### 移除

- 研发页（`/proto`、`/motion-lab`）、实验组件、性能验收夹具、内部报告与生产服务器信息。
- 作者文章、全文译文、Umami 生产 site id、生产域名写死值。
- 未调用的 `lib/mx-protocol.js`、`lib/quotes-feed.js`，以及未引用的截图与伪 CSS。

### 验证

- Windows 与 Ubuntu 全新目录：`npm ci` → `npm run build` → standalone 启动，12 条前台路由 200。
- 真实 Mix Space core v16.4.0 + PostgreSQL 18：文章、译文、评论、留言板、友链申请、点赞。
- 后台管理员登录 → 上传图片 → 建草稿（单图 + 组图）→ 发布 → 前台渲染；真实浏览器验灯箱打开/切换/Escape 关闭。
- 未配置 AI Key、统计关闭时页面正常，不加载统计脚本、不调用模型。

## [未发布]

### 计划

- iOS / Android 真机字体与排版。
- 每篇文章分享卡的生成脚本（当前只有站点通用卡）。
