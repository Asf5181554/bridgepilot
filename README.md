# BridgePilot 联盟客工作台

知乎黑客松 S3「AI × 出海」参赛 Demo，服务于品牌出海联盟客运营。工作台覆盖资料导入、市场和类目适配筛选、邀请与激活、回复协助和跟进记录。

[在线体验](https://bridgepilot-nordhaus-us.garvee-7559.chatgpt.site/#home)

## 本地运行

需要 Node.js 24 或更新版本。仓库包含浏览器端依赖。

```sh
node worker/preview.mjs
```

打开终端显示的地址。若要启用 Gemini，请在本地运行环境中设置 `GEMINI_API_KEY`，可选设置 `GEMINI_MODEL`。在已配置代理的环境中，可使用 `node --use-env-proxy worker/preview.mjs`。

## 体验路径

1. 首页点击「扫描示例回信」，打开一条待处理回信。写信台、回信简报和跟进总表使用相同的 Campaign ID。
2. 点击「跟进邮件」，查看建议并准备英中对照稿。确认登记后检查首页待办和跟进总表。
3. 在「联盟客筛选」打开官网快筛或导入试用资料，对照市场、品类、推广方式与出处。

## 代码结构

| 路径 | 用途 |
| --- | --- |
| `public/` | 工作台界面、浏览器状态、筛选规则、模板和演示素材 |
| `public/evidence-reader/` | PDF.js 与 Tesseract 浏览器运行资源及其许可证 |
| `worker/public-pages.mjs` | 公开网页读取与证据提取 |
| `worker/gemini-reply.mjs` | Gemini 英文起草、中文核对与回复建议 |
| `worker/build.mjs` | 将静态资源与站点服务打包为 Worker |

工作台使用虚构品牌与合成往来。记录保存在当前浏览器。演示中的触达和发送登记均为模拟操作。
