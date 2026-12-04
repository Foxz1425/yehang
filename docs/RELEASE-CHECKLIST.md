# 发布清单

> 2026-12-05 · v0.1.0 · 从夜航 2.0 `v2.0` 派生

## 已完成

- [x] `git archive v2.0` 导出，未带生产 Git 历史
- [x] 剔除研发页（`/proto`、`/motion-lab`）、实验组件、内部报告、验收夹具
- [x] 站点身份、导航、页脚、功能开关收进 `site.config.json`，运行时读取
- [x] 页脚作者句子与海子引文移除；分享卡、OG 卡、字体子集全部重建
- [x] demo 模式 `YEHANG_DEMO=1`：十篇虚构文章、留言、友链，不连库
- [x] 统计默认关闭；友情链接本站卡片、关于页邮箱、后台入口全部配置化
- [x] 中英 README、配置/后台/字体文档、Issue/PR 模板、截图
- [x] Windows 全新目录验证：`npm ci` → `npm run build` → standalone 启动 → 12 条路由 200
- [x] 运行时配置验证：改 `site.config.json` 的站名/开关，刷新即生效（含 BOM 容错）
- [x] `outputFileTracingIncludes` 确认 `site.config.json` 进入 standalone

## 发布前必须由作者确认

- [ ] **代码许可证**：拟 MIT。确认后替换 `LICENSE`（现为「保留所有权利」占位）。
- [ ] **示例文章与界面文案授权**：随模板演示可以，但许可证独立于代码；确认「仅演示、版权保留」或指定 CC 协议。
- [ ] **作者署名**：README 现在写「孙弎（Amos Sun）」与 `amossun.online`；确认保留或改成 GitHub 账号。
- [ ] **Git 提交身份**：当前提交者用 `Amos Sun <amossun@users.noreply.github.com>`；发布前按需改全局 `user.name` / `user.email` 后 amend。
- [ ] **字体体积**：当前子集 2,538 字 / 464KB；是否改用 `--with-common` 的约 1.2MB 版本。

## 尚未验证 / 待补

- [ ] Linux（Ubuntu）上的安装与 standalone 部署
- [ ] 真实 Mix Space 后台：文章取数、评论提交、友链申请
- [ ] 真实后台的媒体发表闭环（单图/组图/灯箱/EXIF）
- [ ] `sql/` 建表脚本与 `npm run db:init`（当前文档列出表名，未附 DDL）
- [ ] iOS / Android 真机字体与排版
- [ ] 分享卡的按文章生成脚本（当前只有站点通用卡）

## 仓库设置（Private → Public）

1. GitHub 新建 private 仓库 `yehang`，push `main`。
2. Settings → General → Template repository 勾选。
3. Topics：`blog` `nextjs` `mix-space` `personal-blog` `template`。
4. 发布 Release `v0.1.0`，附 CHANGELOG。
5. 作者确认许可证与公开内容后转 public。

## 公开前最后一遍

```bash
# 1) 密钥与生产信息
grep -RIn -E "43\.135|210\.16|BUILD_ID|srv/mx|UMAMI_SITE_ID|DEEPSEEK" .
grep -RIn -E "amossun|9058730" app components lib mock

# 2) Git 历史
git log --format='%an <%ae> %s'

# 3) 构建
npm ci && npm run build

# 4) demo 路由
for p in / /posts /about /links /says /memo /log /privacy /feed.xml /sitemap.xml /robots.txt; do
  curl -s -o /dev/null -w "%{http_code} $p\n" "http://127.0.0.1:3000$p"
done
```
