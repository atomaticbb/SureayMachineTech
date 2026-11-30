# 工业刀片厂商指南上线检查

适用于英文文章 `/news/top-10-industrial-blade-manufacturers`。Docker 在 builder 阶段执行完整构建和 `test:release`。任一检查退出失败，镜像构建即停止。

## 本地复验

从仓库根目录运行与正式发布一致的命令。先生成本次代码对应的 HTML、图片和服务端产物，再验收。

```sh
pnpm build:full
pnpm test:release
```

已有本次构建产物时，可单跑 `pnpm test:blade-guide` 定位文章问题。命令自行在本机随机端口提供 `dist/public` 并启动 Puppeteer，无需打开开发服务器。

| 检查范围 | 失败条件示例 |
| --- | --- |
| 原稿与表格 | 正式 HTML 的标题、段落、厂商顺序、表格、列表或加粗与批准稿不符。错误会给出原稿行号。 |
| Logo 与主图 | 厂商小节对应错误的 Logo，响应式图片缺失、宽度声明错误，或浏览器无法解码所选图片。 |
| 内链与产品 | Sureay 品牌或正文入口错误，推荐产品名称、图片、链接与目录不符，目标页面返回跳转、错误状态或错误的 canonical。 |
| 移动端与桌面 | 手机页面横向溢出、对比表不能在自身区域滚动、产品卡片排布错误，或浏览器产生未处理的脚本错误。 |
| 新闻与搜索入口 | 新闻列表没有文章或用了旧主图，构建的 sitemap 缺少文章，分享图或 Article 结构化数据与页面不一致。 |

批准稿在 [原文基线](../../scripts/qa/fixtures/industrial-blade-guide-approved.txt)。以后有意改稿时，使用新确认的稿件更新基线。重新生成预渲染页面即可复验正文、链接和图片；全站验收还包括类型、目录、多语言、SEO 和 Express 路由检查。

## 编辑复核

发布负责人可对照厂商官网目视确认品牌标识，对照采购资料判断排名、价格、交期和“100% compatible”等表述的依据。自动门禁验证已确认稿件能否正确交付。已有的逐家核查记录见[发布前内容审核](../page-audits/page-seo-industrial-blade-manufacturers-2026-11-30.md)。
