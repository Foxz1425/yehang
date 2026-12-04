# 夜航 · Night Flight

> 一个给写作者的个人博客模板。骨白的纸，一条会动的帘子，几行夜里的字。

夜航最初是 [amossun.online](https://amossun.online/) 背后的那个博客。模板保留了视觉、排版和写作体验，去掉了作者的文章、域名、密钥和服务器配置。

**在线 Demo：** <https://demo.amossun.online/>（十篇虚构文章，不连数据库）

你可以拿它：

- **不接后台**，跑一个带十篇示例文章的 Demo，先把样子看起来；
- **接自己的 Mix Space 后台**，当正式博客用；
- 只借排版和动效，改成自己的站。

技术上是 Next.js 15 App Router 前端，内容来自 [Mix Space](https://github.com/mx-space) v16 后台；没有后台时用本地 fixtures。

![首页](docs/screenshots/home-1440-light.png)

---

## 设计

1. **纸是骨白的，字是墨的，梅色只做记号。** `--paper #f1f0ec`、`--ink #1b1916`、`--accent #a8475a`，明暗各一套。
2. **全站一种字。** Noto Serif SC 400/500，自托管、按真实用字收子集；正文零插图，图片只在文章里出现。
3. **线是尺子，不是装饰。** 页头的墨线海图、首页的写作线、友链的星图，都用来量空间；不描边、不做卡片。
4. **动效只做两件。** 首页的帘子，和页面的进场。其他地方不做动画。

这不是可切换的主题包，是这套模板的骨头。想换风格，改 CSS 变量和字体；功能开关在配置里。

## 预览

| 首页 | 文章 |
| --- | --- |
| ![首页](docs/screenshots/home-1440-light.png) | ![文章](docs/screenshots/post-1440-light.png) |

| 友链星图 | 手机 |
| --- | --- |
| ![友链](docs/screenshots/links-1440-light.png) | ![手机](docs/screenshots/home-390-light.png) |

| 文章里的图片与组图 | 灯箱 |
| --- | --- |
| ![媒体](docs/screenshots/media-1440-light.png) | ![灯箱](docs/screenshots/media-lightbox-1440.png) |

## 功能

- 首页帘子、最近三篇、写作线、题记、更早的文章
- 文稿：分类、搜索、排序、分页；索引不全时明确标注
- 文章：文学化排版、阅读进度、引文、上下篇、评论、分享卡；Lexical 与 Markdown 混排
- 图片：单图 / 组图 / 环绕图 / 灯箱 / EXIF
- 四语：中、英、日、韩；界面文案与文章译文分层切换
- 明 / 暗 / 跟随系统，无闪烁切换
- RSS、sitemap、robots
- 留言（文章评论 + 留言板）、友链申请（落库、后台审核）
- 一言：书摘与自己稿子里的句子
- 友链：后台名单 + 星图展示
- 统计：自建 Umami，可选，默认关闭
- 字体与分享卡：运行时 manifest，换字体/卡片不用重新构建

## 快速开始

要求 Node.js 20.11+、npm 10+。

```bash
git clone https://github.com/<your-name>/yehang.git
cd yehang
npm install
cp .env.example .env.local     # 默认 YEHANG_DEMO=1
npm run dev                    # http://localhost:3000
```

Demo 模式不连数据库、不连后台、不读任何密钥：十篇示例文章、留言、友链都来自 `mock/`；点赞和留言只写内存，刷新还原。示例里的作者「司南」是虚构人物。

### 接自己的后台

1. 按 [Mix Space 文档](https://github.com/mx-space/core) 部署 core v16.4+ 与 admin，准备 PostgreSQL。
2. 在后台建 `about` / `guestbook` / `says` 三个页面（slug 固定；不建也能启动，这三块会留空）。
3. 建模板自己的表：`npm run db:init`（只建 `yehang_*`，不碰 core 的表）。
4. `.env.local` 里填 `MX_API_URL`、`PG_*`，把 `YEHANG_DEMO` 设为 `0`。
5. `npm run dev`；部署见下一节。

夜航只读 core 的文章、页面、友链、评论；只写自己的点赞、摘句与译文缓存表。协议与建表见 [`docs/04-接入后台.md`](docs/04-接入后台.md)。

## 个性化

站点身份集中在一个文件：`site.config.json`。服务端运行时读取，改完刷新就生效，不用重新构建。

| 字段 | 作用 |
| --- | --- |
| `site.url` | 站点地址，决定 canonical、RSS、sitemap、分享卡、友链申请回调 |
| `site.name` | 站名，可写一种语言，也可写 `{zh,en,ja,ko}` |
| `site.description` | 站点描述 |
| `site.locale` / `site.icon` / `site.ogImage` / `site.since` | 语言、图标、分享卡、起始年份 |
| `author.name` / `avatar` / `email` / `intro` | 署名、头像、联系邮箱、关于页导语 |
| `home.hero.lead` / `home.hero.lines` | 首屏一行小字与两行大字 |
| `footer.note` / `tagline` / `icp` | 页脚句子与备案号，支持 `{site}`、`{author}`、`{year}` |
| `nav` | 导航顺序与开关，取值 `posts` `says` `links` `memo` `about` `log` |
| `features` | `says` `memo` `links` `log` `stats` `aiTranslate` `bookQuotes` |
| `admin.path` | `/admin` 跳转地址，空则回首页 |
| `links.desc` / `links.rules` | 友链里本站描述与换链规矩 |
| `integrations.mixspace.apiUrl` | 后台地址（`MX_API_URL` 可覆盖） |
| `integrations.umami.*` | 统计脚本地址与站点 ID，留空则不加载 |
| `theme.accent` | 梅色 |

图标与分享卡是文件：替换 `app/icon.png`、`app/apple-icon.png`、`public/og/site.png`。

字体是自托管的 Noto Serif SC 子集（当前 2,511 字，约 456KB）。换字体或补字：

```bash
npm run setup:tools
# 把 NotoSerifSC-VF.ttf / NotoSerifKR-VF.ttf 放进 tools/fonts-src/
npm run font:check                  # 先查数据库里有没有缺字
npm run font:build                  # 只收仓库里真实出现的字
npm run font:build -- --from-db     # 额外收后台文章/页面/评论/译文里的字
npm run font:build -- --with-common # 额外收 GB2312 一级字，给新文章兜底
```

细节见 [`docs/05-字体与分享卡.md`](docs/05-字体与分享卡.md)。

## 部署

```bash
npm ci
npm run build
node .next/standalone/server.js     # 默认 3000，PORT 可改
```

standalone 不会自动带静态资源，也不会读仓库根的 `.env.local`；变量要交给进程：

```bash
cp -r public .next/standalone/
cp -r .next/static .next/standalone/.next/

YEHANG_DEMO=1 SITE_URL=https://your.site \
  node .next/standalone/server.js
```

`site.config.json` 已由 `next.config.mjs` 的 `outputFileTracingIncludes` 追踪进 standalone；换站名直接改 `.next/standalone/site.config.json`，刷新即可。

生产环境把变量写进 systemd，不要只写进 `.env.local`（standalone 不读它）：

```ini
# /etc/systemd/system/yehang.service
[Unit]
Description=Night Flight blog
After=network-online.target postgresql.service

[Service]
Type=simple
WorkingDirectory=/srv/yehang/.next/standalone
Environment=PORT=3000
Environment=SITE_URL=https://your.site
Environment=YEHANG_DEMO=0
Environment=MX_API_URL=http://127.0.0.1:2333/api/v3
Environment=PG_HOST=127.0.0.1
Environment=PG_PORT=5432
Environment=PG_USER=mx
Environment=PG_PASSWORD=...
Environment=PG_DATABASE=mx_core
Environment=YEHANG_LIKE_SALT=...
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
```

`YEHANG_LIKE_SALT` 或工作目录下的 `data/like-salt` 要跟数据库一起备份；丢了它，旧点赞会被当成新访客。

nginx 反代要点：

```nginx
location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
}

# 后台 API 直连 core，别让 Next 再包一层
location /api/v3/ {
    proxy_pass http://127.0.0.1:2333/api/v3/;
}
```

生产必须设 `SITE_URL`，否则 canonical 会指向占位地址。

升级、补字、备份与 core 升级检查见 [`docs/06-维护.md`](docs/06-维护.md)。

## 目录结构

```
app/              路由与页面（首页、文稿、文章、关于、留言、一言、友链、迭代）
components/       页面组件（帘子、海图、星图、写作线、灯箱、评论……）
lib/              取数、语言层、渲染、配置读取
mock/             demo 数据（十篇虚构文章）
public/           字体、图标、分享卡、demo 图片
scripts/          db:init 等一次性脚本
sql/              模板自建表 DDL
tools/            字体子集构建与缺字检查
docs/             配置、后台协议、字体、截图
site.config.json  站点身份
```

## 技术栈

Next.js 15（App Router、standalone）、React 19、PostgreSQL、Lexical + Markdown、自托管 WOFF2、Umami（可选）、DeepSeek（可选，仅服务端）。没有 UI 框架、动画库或 CSS-in-JS：样式是一份 CSS 变量 + 手写规则，动画是 requestAnimationFrame。

## 已知限制

- 安装/构建在 Windows 与 Ubuntu（Node 26、PostgreSQL 18）上验证过；macOS 未单独验证。
- 图片上传依赖 Mix Space 后台，模板只负责前台渲染；媒体发表闭环已在隔离的真实 core 上验证。
- 四语界面文案在 `lib/lang-dict.js`；新增语言要补一份表。
- AI 译文是可选服务，需要自己的 DeepSeek Key；不配也能正常发文。
- 每篇文章的分享卡生成脚本未随模板提供；只带站点通用卡，后台换图即可。
- iOS / Android 真机字体与排版未测。

## 贡献

见 [CONTRIBUTING.md](CONTRIBUTING.md)。改视觉前先读上面的四条原则；不要为了加功能把纸做成 Dashboard。

## 许可

- **代码**：MIT，版权归 2026 孙弎（Amos Sun）。见 [LICENSE](LICENSE)。
- **示例文章与界面文案**：版权归作者所有，随模板仅作演示，不随代码许可证授权；见 [NOTICE.md](NOTICE.md)。换成自己的内容后再发布。
- **字体**：Noto Serif SC / Noto Serif KR，SIL Open Font License 1.1，版权归 Adobe；全文见 `docs/OFL.txt`，第三方声明见 `docs/THIRD-PARTY-NOTICES.md`。
- **依赖**：MIT / BSD-3-Clause / Apache-2.0（含可选 LGPL 的 sharp），不随仓库分发。

## 作者与出处

夜航由 **孙弎（Amos Sun）** 设计并写作，原创站点：[amossun.online](https://amossun.online/)。示例文章为虚构内容，与原站文章无关。

---

> 夜航是站的名字；写字的人是你。
