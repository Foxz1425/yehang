# 发布清单

> 2026-12-05 · v0.1.0 · 从夜航 2.0 `v2.0` 派生

## 已完成

- [x] `git archive v2.0` 导出，未带生产 Git 历史
- [x] 剔除研发页（`/proto`、`/motion-lab`）、实验组件、内部报告、验收夹具
- [x] 站点身份、导航、页脚、功能开关收进 `site.config.json`，运行时读取
- [x] 页脚作者句子与海子引文移除；分享卡、OG 卡、字体子集全部重建
- [x] demo 模式 `YEHANG_DEMO=1`：十篇虚构文章、留言、友链，不连库；示例文章带单图与组图
- [x] 统计默认关闭；友情链接本站卡片、关于页邮箱、后台入口全部配置化
- [x] 去除 `/srv/mx`、`/root` 私有路径读取；数据库、AI Key、口令、点赞盐全部走环境变量
- [x] 中英 README、配置/后台/字体文档、Issue/PR 模板、真实 Demo 截图
- [x] `sql/init.sql` + `npm run db:init`：空库建表、重复执行幂等
- [x] `npm run font:check`、`font:build -- --from-db`、`--with-common` 验证
- [x] Windows 全新目录：`npm ci` → `npm run build` → standalone 启动 → 12 条路由 200
- [x] Linux（Ubuntu 26.04 / Node 26.13）全新目录：安装、构建、standalone 启动、12 条路由 200
- [x] 真实 Mix Space core v16.4.0：文章/译文/评论/留言板/友链申请/点赞
- [x] 真实后台媒体闭环：登录 → 上传 → 草稿（单图 + 组图）→ 发布 → 前台渲染；浏览器灯箱打开/切换/Escape
- [x] 未配置 AI、统计关闭时页面正常，不加载统计脚本、不调用模型
- [x] 代码许可证确定 MIT；示例内容版权声明独立保留
- [x] 公开前密钥/隐私扫描（生产 IP、数据库口令、AI Key、Umami id、内部路径 0 命中）
- [x] GitHub private 仓库 `Foxz1425/yehang`，已勾选 Template repository，topics 已设
- [x] 在线 Demo `https://demo.amossun.online/`（A 记录 + nginx + Let's Encrypt，demo 服务与生产 core 隔离）
- [x] Release v0.1.0 与 tag
- [ ] 作者确认后转 public

## 尚未验证 / 待补

- [ ] iOS / Android 真机字体与排版
- [ ] 每篇文章分享卡的生成脚本（当前只有站点通用卡）

## 仓库设置（Private → Public）

1. GitHub 新建 private 仓库 `yehang`，push `main`。已完成。
2. Settings → General → Template repository 勾选。已完成。
3. Topics：`blog` `nextjs` `mix-space` `personal-blog` `template`。已完成。
4. 发布 Release `v0.1.0`，附 CHANGELOG。已完成。
5. 公开前再跑下面「公开前最后一遍」，通过后转 public。

## 公开前最后一遍

```bash
# 1) 密钥与生产信息（把 <your-server-ip> 换成自己的，检查时用实际值）
grep -RIn -E "<your-server-ip>|srv/mx|root/ai-key|BUILD_ID|UMAMI_SITE_ID|DEEPSEEK_API_KEY=|sk-[A-Za-z0-9]{10,}" . --exclude-dir=node_modules --exclude=package-lock.json

# 2) Git 历史
git log --format='%an <%ae> %s'

# 3) 构建
npm ci && npm run build

# 4) demo 路由
for p in / /posts /about /links /says /memo /log /privacy /feed.xml /sitemap.xml /robots.txt; do
  curl -s -o /dev/null -w "%{http_code} $p\n" "http://127.0.0.1:3000$p"
done
```
