# 龍琉版本记录

## 0.6.0-alpha.86

- 白色、黑色、Dragon Forest 和龍琉共用文档阅读配色规则。弹层使用不透明背景，文字、焦点和状态提示随主题切换。
- `@dragon-liquid/dlmdx@0.1.2` 将编辑器、文档预览、代码块和工具弹窗接入同一套主题颜色。

## 0.6.0-alpha.85

- MarkdownX 编辑器、预览和项目引擎由 `@dragon-liquid/dlmdx` 独立提供。官方组件块可从 `@dragon-liquid/vue/mdx` 注册，复用宿主的 DL 控件及配置。

## 0.6.0-alpha.84

- 下拉、选择器和手风琴控件使用统一的 SVG 箭头。业务组件可以复用 `DlChevronIcon`。
- `DlSelect` 支持向触发按钮传递 ARIA 属性和自定义样式。`DlSelect` 和 `DlPopover` 支持指定浮层挂载目标，可在元素全屏时继续操作。

## 0.6.0-alpha.83

- 新增 `DlAccordionMenu`。支持分组单开、跨组搜索、搜索回车选中和侧栏收起后的图标菜单。宿主可以控制当前项、展开分组与搜索输入。

## 0.6.0-alpha.79

日期：2026-11-13。

- 新增 Dragon Liquid 深色预设，迁移 TodoMoe 旧版的深绿背景、橙金按钮、玻璃面板与绿蓝紫进度条。主题 ID 为 `dragon-liquid`，可与 Dragon Forest 独立选择。
- 支持通过 `--dl-page-background` 和 `--dl-sidebar-background` 将主题的渐变背景用于应用外壳，分别可回退到现有页面和侧栏背景。

## 0.6.0-alpha.78

日期：2026-11-09。

- `DlDropdownMenu`、`DlSelect` 新增 `v-model:hoverValue` 和 `hover` 事件，值为可操作项的字符串标识或 `null`。悬停和键盘焦点不改变已选值；移出、失焦、关闭、选项移除/禁用、页面隐藏及卸载时统一清空。
- 主题管理器增加 `previewTheme` 和 `setPreviewTheme(name | null)`，临时预览不写入持久偏好；确认选择后保存主题，清空预览恢复已选主题或系统模式。
- 补齐已发布包中的 MarkdownX 接口测试、正文导航和宿主图片加载能力及其文档。

## 0.6.0-alpha.77

日期：2026-11-04。

- `DlAlertDialog` 新增 `loading`、`confirmDisabled`、`closeOnConfirm` 和默认内容插槽。默认确认行为保持兼容；异步模式由宿主在成功后关闭，失败时可保留错误并重试。
- 加载期间禁用确认与取消，阻止 Escape 关闭；操作按钮复用 `DlButton`，保留安全取消的初始焦点。
- 展厅新增完整异步确认案例，校正 DataTable、ToolbarMenu、TreeMenu 的已实现状态和原始引入版本，目录审计检查可用状态。
- TodoMoe Vue 工作台与展厅对齐 alpha.77 本地 tarball；TodoMoe 接入单条、批量和部分失败重试。

升级方式与后续计划见 [控件库升级计划](docs/COMPONENT_UPGRADE_PLAN.md)。
