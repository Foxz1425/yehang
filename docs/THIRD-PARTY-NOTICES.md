# 第三方声明

本仓库包含或依赖以下第三方作品。代码许可证见 `LICENSE`（MIT）；示例文章与界面文案另按文末说明保留版权。

## 字体

| 字体 | 文件 | 许可 | 版权 |
| --- | --- | --- | --- |
| Noto Serif SC（子集） | `public/font/noto-serif-sc.<hash>.woff2` | SIL OFL 1.1 | Copyright 2017-2024 Adobe |
| Noto Serif KR（子集） | `public/font/yh-korean-serif.<hash>.woff2`、`...inline...woff2` | SIL OFL 1.1 | Copyright 2017-2024 Adobe |

- 源文件：Noto Serif SC VF / Noto Serif KR VF，版本 `2.003-H1`，name 表声明 OFL 1.1。
- 仓库中的 WOFF2 为按站点用字裁切的子集，属于 OFL 意义上的 Modified Version；name 表未声明 Reserved Font Name，因此沿用原字体名并注明「子集」。
- 许可证全文：`docs/OFL.txt`。分发时该文件必须随字体一起保留。
- 重新生成子集：`tools/font-subset.cjs`，说明见 `docs/05-字体与分享卡.md`。模板当前子集为 2,511 字（1,270 汉字），由仓库内示例内容与界面文案收字生成。

## 依赖

模板不提交 `node_modules`，使用者通过 `npm install` 获取。主要依赖：

| 包 | 许可 |
| --- | --- |
| next | MIT |
| react / react-dom | MIT |
| pg | MIT |
| subset-font（字体工具，可选安装） | BSD-3-Clause |
| fontverter / harfbuzzjs / wawoff2 / pako | BSD-3-Clause / MIT / MIT / MIT AND Zlib |
| @img/sharp-*（Next 可选原生图像依赖） | Apache-2.0 AND LGPL-3.0-or-later |
| caniuse-lite（构建期数据） | CC-BY-4.0 |

- **sharp / libvips**：LGPL-3.0-or-later。若部署环境打包了 `node_modules`，需保留其许可证与源码获取方式（libvips 官方提供源码）。
- **caniuse-lite**：CC-BY-4.0，数据来自 <https://caniuse.com>。

完整列表可在安装后运行 `npx license-checker --summary` 生成；发布前把结果附在本文件末尾。

## 协议参考

- Mix Space core v16.4.0：<https://github.com/mx-space/core>。模板只通过 HTTP 调用其 API，不包含其代码；部署时按其仓库许可证执行。
- Lexical：<https://github.com/facebook/lexical>（MIT）。模板只渲染 Lexical 的 JSON 结构，不打包编辑器。
- Innei/haklex：<https://github.com/Innei/haklex>。Lexical 节点的字段依据其导出结构整理，协议记录见 `docs/04-接入后台.md`。

## 示例内容

`mock/` 下的十篇示例文章、`lib/lang-dict.js` 的界面文案、`lib/log.js` 的示例迭代记录，版权归作者所有，仅随模板作演示，不随代码许可证授权。使用前请替换为自己的内容，或保留出处。

## 外部服务

Umami、DeepSeek、hitokoto 均为可选集成，模板不包含其代码或密钥；启用前请阅读各自的服务条款与隐私政策。

