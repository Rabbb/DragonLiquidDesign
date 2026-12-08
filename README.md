# 龍琉（Dragon Liquid Design）

龍琉是从 `O:\DEV\Todo.Moe\fd` 的视觉语言中独立提取出的 Vue 3 UI 组件库。新实现以 Reka UI 提供无障碍交互原语，以 Tailwind CSS 提供样式基础，以 Tailwind Variants 管理组件变体；源 TodoMoe 工程保持只读。

工程约束、迁移范围和发布流程见 [工程文档](docs/ENGINEERING.md)。

当前实施顺序、消费方验证与验收条件见 [控件库升级计划](docs/COMPONENT_UPGRADE_PLAN.md)，版本变化见 [版本记录](CHANGELOG.md)。

## 目录

- `packages/vue`：发布为 `@dragon-liquid/vue` 的组件包
- `packages/mdx`：发布为 [@dragon-liquid/dlmdx](packages/mdx/README.md) 的 MarkdownX 编辑器与文档运行时
- `crates/dl-mdx-core`：MarkdownX 解析、安全检查、完整性哈希和预览代码高亮使用的 Rust/WASM 核心
- `apps/showcase`：使用工作区组件包的静态展厅
- `registry`：本地 npm 包产物（`.tgz`）
- `docs`：工程与使用文档

## 预期命令

```powershell
npm install
npm run build
npm run build:showcase
npm test
npm run publish:local
npm run publish:registry
```

本机 IIS 组件展厅部署在 `O:\DragonLiquidDesign.deploy`，访问地址：

```text
http://localhost:8030/
```

局域网 npm Registry 地址为 `http://192.168.2.101:4873/`，运行目录为 `O:\NpmRegistry`。
普通安装无需登录；发布使用 `dragon-publisher` 账号。`npm run publish:registry` 会先执行类型检查、测试和构建，再发布到本地 Registry。
服务运行与账号说明见 `O:\NpmRegistry\README.md`。

`npm run publish:local` 生成 `registry/` 中的离线压缩包。已有 IIS 下载站点 `DragonLiquidPackages` 位于
`O:\DragonLiquidPackages.deploy`，地址为 `http://localhost:8031/`。

展厅首页用于介绍设计系统；点击顶部“组件”进入文档工作台。组件文档使用
`/components/{component}/{scenario}` 深链；额外场景按 `0..n` 声明，左侧只在确有场景时
展开子菜单，右侧只渲染当前案例。目录可按组件族、用途、网站类型、用户流程和数据类型切换分组，且允许控件跨组复用；稳定、先行与 TodoMoe 迁移控件全部可用。先行组件继续显示
`ALPHA`，表达 API 仍可能演进，但不再使用 ROADMAP 占位页。
组件文档按组件族生成异步 chunk；每个组件先展示一个完整基础案例，仅在确有独立业务场景时增加子菜单。
每个组件页都包含由源码自动生成的 Props API 表；遇到公开结构化类型时追加字段表，并以按需加载的 `vxe-table` 渲染。正式导出的 102 个目录组件还统一提供 `DlComponentRef` 实例控制器，组件页会继续展示事件表与实例方法表；Button 的“实例控制”场景可直接测试属性覆盖、方法调用和事件记录。
顶部“实例体系”导航对应 `/instance-api`，集中说明受管包装层、运行时属性优先级、v-model 同步、可取消事件管线、组件行为与 SSR 边界。
顶部“路径选择器”作为独立栏目直达 `DlPathPicker`，并提供班级学生、国家省市、商品动态参数和跨分支多选四类完整案例。

MarkdownX 文档使用 `/mdx/{page}` 深链和固定侧栏分页展示概览、项目引擎、宿主与附件、`DlMdx` API、编辑语法、语言服务、Rust/WASM 内核、共享脚本与安全边界；`/mdx` 默认进入概览。MDX 接口表直接从源码生成，附件页说明 `referenceMode: 'document-save'` 下“上传暂存、保存建引用、定时回收”的宿主契约。

消费项目的 `.npmrc` 配置组件包作用域：

```ini
@dragon-liquid:registry=http://192.168.2.101:4873/
```

文档站内置白色、黑色、Dragon Forest 和龍琉四套配色。控件和 MarkdownX 使用同一套文字、表面、边框和状态色。

安装固定版本：

```powershell
npm install @dragon-liquid/vue@0.6.0-alpha.86 --save-exact
```

对应依赖配置：

```json
{
  "dependencies": {
    "@dragon-liquid/vue": "0.6.0-alpha.86"
  }
}
```

发布标签为 `alpha`。后续修改需要提升包版本再发布，已发布版本不可覆盖。
