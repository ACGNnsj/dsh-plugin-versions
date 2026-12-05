# 插件版本一览 · dsh-plugin-versions

给 DeepSeek Harness 的「插件」页加一个标签页：列出所有已安装组合包的版本，标出哪些能更新，点一行直接跳到官方组合包详情页的「版本」区块完成更新。

## 截图

![版本一览标签页](assets/screenshot-versions-tab.png)

## 它解决什么

DSH 官方的「版本」区块和更新按钮只出现在 **从 registry 安装、且被 Host 标为 `updatable`** 的第三方组合包详情页里。想确认「我这堆插件哪个该更新」，得逐个点进去看。这个插件把这件事摊平成一屏。

## 功能

- 插件页新增第 4 个标签页「版本一览」（`plugins.tab`，`order: 40`）
- 先渲染本地版本，再逐行后台查 registry；只查 `updatable && !official` 的行。查询优先走 `https://registry.npmmirror.com`（宿主会把镜像当第一顺位，镜像没收录时自动回落配置的 registry），第一次查询兼当测速：快就走 12 路并发池，慢就退回 3 路——实测 12 个包，镜像 6 路 6.32s、9 路 6.06s、12 路 4.71s、16 路回升到 5.18s
- 后台重查的优先级：没有缓存的行最先查，其次按缓存时间从旧到新（每行单独记录 `at`）
- 结果缓存在 `localStorage`（`dsh-plugin-versions:cache:v1`）：再次打开先秒出上次的版本与状态，同时后台重新检查并逐行替换，表头显示「检查于 MM-DD HH:MM」
- 支持本地包名搜索（忽略大小写、只过滤当前列表，不触发新的 registry 查询）；可打开的包名是原生按钮，支持 Tab、Enter 和 Space
- 状态分档：`更高发布版 x` / `所查源未发现更高版本` / `随 DSH 更新` / `无官方版本区块` / `从 Git 安装` / 排队等待… / 检查中… / 检查失败（附错误原文前 300 字）；候选版本的作答源、预发布、弃用和截断提示放在悬停说明里
- 可更新的行排前面，其余按包名排序
- 点一行 → `openPackage(name)` 打开官方组合包详情页，并自动滚到底，直接落在「版本」区块
- 从详情页返回后，列表恢复离开前的搜索词、滚动位置和焦点（焦点回到刚才点开的包名按钮）
- 详情页底部追加「↑ 回到顶部」（`plugins.detail.section`，`order: 999`）

更新动作本身完全走官方界面，本插件不实现任何更新流程。

## 安装

仓库即 bundle。二选一：

```bash
# 已在本机：用 DSH 的插件管理器装这个目录
plugin_manager install_bundle target=<绝对路径>/dsh-plugin-versions
```

或作为 npm 包安装到 profile（需先发到 registry）。注册靠 `cordis.patch.yml` 的 `- insert:` 一行，插件不会改写 profile 的任何文件。

## 结构

```
package.json          清单：dsh.bundle.patch / dsh.client / exports ./client
cordis.patch.yml      注册一行：- insert: [{ id, name }]
index.js              Host half（空实现，只为满足 bundle 契约）
client.js             浏览器半：纯 JS，window.__ModuleLoader__.load 懒加载工厂
locale/{zh,en}.json   显示元数据 meta.title / meta.description
icon.svg              列表图标
```

## 开发

客户端没有构建步骤：`client.js` 直接是产物，改完在「插件」页点刷新即可生效（`Ctrl+R` 在桌面端不触发重载）。渲染逻辑可以用 `vm` + 假 React 离线自证。

## 数据来源与权限

只读调用 Host 的 `pluginManager.listBundles()` 与 `pluginManager.listVersions(name, {})`。前者不触网；后者每个包最多打 2 个 registry（含 fallback 镜像），单包最坏约 140 秒，因此必须串行且只查可更新的行。

## 兼容性

清单里声明了 DSH 版本依赖：

```json
"engines": { "dsh": ">=0.2.0-rc.1 <0.3.0-0" }
```

宿主在安装、启用、以及列出可安装版本时会校验这个区间（`evaluatePluginCompatibility()`，预发布版也计入区间），不满足就拒绝装载，而不是装上去再炸。

字段层面还做了双兼容：DSH 0.2.2 起 `pluginManager.listBundles()` 把「能否更新」从布尔 `updatable` 改成了 `update: "registry" | "git"`，本插件两个字段都认（`updateKind()`），新旧宿主都不会把整张表判成「无官方版本区块」。

## 变更记录

- **0.1.14** — 从官方详情页返回「版本一览」后，恢复离开前的搜索词、滚动位置和焦点（焦点回到刚才点开的那个包名按钮）；恢复逻辑全在插件内部，不依赖宿主接口、不跨重启。回到列表时会作废上一次「跳到底部」的重试，避免把恢复好的位置又推到底。
- **0.1.13** — 更新检查的并发改为实测调优后的固定 4 路：旧版的串行首包探针 + 12 路快通道在本机反而拖慢（12 路 × 宿主内层 4 路 = 48 个 pnpm 抢机器），实测 61 个可查包一轮从约 90s 降到约 65-75s；每次查询带上宿主支持的 AbortSignal，点「刷新」会放弃上一轮在途查询；镜像连续失败时把选源交还宿主，不再在一棵树上吊死；不再由客户端给单包掐表（会把慢包误记成「检查失败」）。
- **0.1.11** — 滚动容器改为按视口宽度自适应（不再硬编码侧边栏 180px 与 400px 宽度），两个滚动函数共用同一段选择逻辑；检查结果改为每 10 行合并写一次 localStorage（原先每行一次全量 `JSON.stringify`，90 个包约 90 次）；删掉两处从未被调用的函数。
- **0.1.12** — 增加本地包名搜索与键盘可达的包名按钮；更新状态改为区分更高发布版、所查源未发现更高版本、排队/检查中与失败，并显示带日期的检查时间；修复失败状态的刷新收尾和错误原文显示。
- **0.1.10** — 详情页按钮左移并放大点击区。
- **0.1.9** — 快镜像通道并发放宽到 12 路。

## 许可

MIT
