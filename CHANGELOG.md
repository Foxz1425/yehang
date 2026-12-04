# 更新记录

格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循语义化版本。

## [0.1.0] - 2026-12-05

### 新增

- 从夜航 2.0（`v2.0`）派生模板基线，全新 Git 历史，不带生产提交记录。
- 站点身份配置化：`site.config.json` 运行时读取，站名、描述、作者、首页大字、页脚、导航、功能开关、主题色都可改。
- Demo 模式：`YEHANG_DEMO=1` 时用 `mock/` 的十篇虚构文章与留言，不连后台与数据库。
- 模板字体子集：Noto Serif SC 2,538 字 / 464KB，韩文单独一份；`tools/font-subset.cjs` 可重建。
- 通用分享卡、示例文章、README（中英）、配置/后台/字体的文档、Issue 与 PR 模板。

### 变更

- 页脚不再写死任何人的句子与海子引文。
- 统计默认关闭；只有配置了 Umami 才加载脚本。
- `/admin` 入口由 `YEHANG_ADMIN_PATH` / `admin.path` 决定，源码里不写后台地址。
- 友链本站卡片、换链规则、关于页联系邮箱全部改为配置。

### 移除

- 研发页（`/proto`、`/motion-lab`）、实验帘子组件、性能验收夹具、内部报告与生产服务器信息。
- 作者文章的分享卡、作者全站语料的字体子集、Umami 生产站点 ID。
- 未调用模块 `lib/mx-protocol.js`、`lib/quotes-feed.js`，未引用的四张截图，以及图片上传组件的孤立 CSS。
- `npm start` 改为直接运行 standalone server（`next start` 与 `output: standalone` 不兼容）。

## [未发布]

### 计划

- 补 `sql/` 建表脚本与 `npm run db:init`。
- Linux 部署验证。
- 真实 Mix Space 后台的媒体发表闭环验证。

