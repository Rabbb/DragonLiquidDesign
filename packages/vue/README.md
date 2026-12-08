# @dragon-liquid/vue

MarkdownX 已迁移到独立 npm 包 [@dragon-liquid/dlmdx](../mdx/README.md)。文档里使用 DL 官方控件时，从 `@dragon-liquid/vue/mdx` 导入 `createDlMdxOfficialRegistry()`。

## API 调用测试

`DlApiTester` 支持 HTTP 方法、查询参数、请求头、独立 Bearer Token、JSON、文本、URL 编码表单和文件表单。点击“发送请求”才会调用接口，显示 HTTP 状态、耗时、响应头和正文；支持取消、超时及复制 Bash cURL。浏览器请求受目标接口 CORS 限制，不携带站点 Cookie，不跟随重定向，正文最多显示 1 MiB。

```md
+++component:ApiTester
title = "查询接口"
url = "https://api.example.com/items"
method = "GET"
query = "page=1"
+++end
```

Token 输入仅保留在控件内存中，复制 cURL 默认遮蔽认证请求头。宿主可安装 `createDlApiTesterPolicy({ enabled: () => false })` 禁止执行，文档属性不能覆盖该策略。受保护的 Markdown 图片可通过 `createDlMdxImageLoader((url, signal) => fetchImage(url, signal))` 加载，返回 Blob 或图片地址；Blob 地址在控件卸载时释放。

## 文档导航窗格

`DlNavigationPane` 自动读取正文标题并跟踪当前章节。桌面空间足够时显示右侧浮动目录；窄屏或分栏空间不足时显示右下角菜单按钮。没有标题时不显示，打印时隐藏。

在 DlMdx 正文中使用官方组件块，无需注册脚本：

```md
+++component:NavigationPane
title = "本页目录"
minLevel = 2
+++end

## 接口说明

正文内容。
```

也可在 Vue 页面使用 `<DlNavigationPane target-id="document-content" />`。`targetId` 指定包含标题的正文容器，省略时读取组件所在的 DlMdx 文档；嵌入正文时自动为浮动目录预留宽度。`items` 可指定条目，`minLevel` / `maxLevel` 限定标题层级，`breakpoint` 指定桌面断点，`topOffset` 为固定顶栏预留高度，`width` 设置目录宽度。同一正文重复放入导航组件时只显示一份。

## Portal 浮层层级

组件库使用 `data-dl-layer` 和主题变量统一管理 Portal 浮层，不依赖组件在业务 DOM 中的嵌套关系：

| 层级 | 默认值 | 用途 |
| --- | ---: | --- |
| `--dl-layer-modal` | 1000 | Dialog 遮罩和内容基准 |
| `--dl-layer-popover` | 1030 | Popover |
| `--dl-layer-select` | 1050 | Select、Dropdown |
| `--dl-layer-tooltip` | 1070 | Tooltip |
| `--dl-layer-message` | 2010 | Message |
| `--dl-layer-notification` | 2050 | Toast、全局通知 |

层级上下文参考 Ant Design：顶层 Dialog 使用 `1000`，容器上下文递增 `100`，Select 等消费型浮层再递增 `50`。因此顶层 Select 默认是 `1050`，Dialog 内通过 Portal 渲染的 Select 自动提升到 `1150`；嵌套 Dialog、Popover 和 Tooltip 也会继续递增。业务主题可以覆盖变量，浮层组件也可以用 `z-index` 属性覆盖。

龍琉（Dragon Liquid Design）的 Vue 3 组件包，使用 Reka UI、Tailwind CSS 与 Tailwind Variants 构建。

```ts
import { DlButton, DlCard, DlCheckbox, DlDialog, DlInputSearch, DlTabs } from '@dragon-liquid/vue'
import '@dragon-liquid/vue/style.css'
```

```vue
<DlCard interactive>
  <DlInputSearch v-model="keyword" placeholder="搜索收藏" />
  <DlButton>确认</DlButton>
</DlCard>
```

## 多套主题与日夜模式

组件库提供浅色 `white`、深色 `black`、Dragon Forest（`forest`）和龍琉（`dragon-liquid`）四套文档配色。默认跟随浏览器日夜模式，白天使用 `white`，夜间使用 `black`。白天和夜间也可以设置为同一主题。

```ts
import { createApp } from 'vue'
import { createDlTheme } from '@dragon-liquid/vue'
import App from './App.vue'

const theme = createDlTheme({
  mode: 'system',
  lightTheme: 'white',
  darkTheme: 'black', // 改成 white 即可让夜间仍使用白色主题
  storageKey: 'my-site-theme',
  themes: [
    {
      name: 'brand-blue',
      label: 'Brand Blue',
      colorScheme: 'light',
      base: 'white',
      tokens: {
        '--dl-accent': '#356b92',
        '--dl-accent-text': '#285778',
        '--dl-border-focus': 'rgba(53, 107, 146, 0.72)',
      },
    },
  ],
})

createApp(App).use(theme).mount('#app')
```

组件通过 `useDlTheme()` 获取主题管理器。`setMode('system' | 'light' | 'dark')` 切换模式，`setTheme(name)` 选中已注册的主题，`clearThemeOverride()` 恢复当前模式的配色。`registerTheme()` 支持在运行时注册自定义主题。设置 `storageKey` 后，用户的选择会写入 `localStorage`。已保存的主题下线时，页面按保存的模式选色。

## 组件实例、运行时属性与事件

包入口导出的 102 个目录组件都带有统一的 `DlComponentRef`。声明式 props 和 `v-model` 仍然是常规数据流；需要桌面应用式控制时，可通过模板 `ref` 建立响应式实例覆盖：

```vue
<script setup lang="ts">
import { ref } from 'vue'
import {
  DlButton,
  type DlComponentRef,
  type DlPropertyChangeEvent,
} from '@dragon-liquid/vue'

const button = ref<DlComponentRef | null>(null)

function connect(instance: DlComponentRef) {
  instance.on('propertyChange', (event: DlPropertyChangeEvent) => {
    console.log(event.name, event.previousValue, event.value)
  })
}

function save() {
  button.value?.setProperties({ variant: 'primary', loading: true })
}
</script>

<template>
  <DlButton ref="button" @ready="connect">保存</DlButton>
</template>
```

所有组件统一提供以下行为：

- 属性：`getProperty`、`getProperties`、`setProperty`、`setProperties`、`resetProperty`、`resetProperties`。
- 状态：`getValue`、`setValue`、`clear`、`open`、`close`、`toggle`、`enable`、`disable`、`show`、`hide`。
- DOM：`focus`、`blur`、`click`、`select`、`scrollIntoView`。
- 事件：`on`、`once`、`off`、`offAll`、`dispatch`；也可继续使用模板 `@事件名`。
- 反射：`getPropertyNames`、`getMethodNames`、`getEventNames`、`invoke`。

`beforePropertyChange` 与 `beforeMethodCall` 支持 `preventDefault()`。实例设置 `modelValue`、`open`、`page` 等受控属性时，会同步调用对应的 `update:*` 监听器；`resetProperty()` 删除实例覆盖后，组件会重新跟随父组件 props。Accordion、NumberField、Pagination、Stepper、Tabs、TagsInput与 Tree 还提供面板、步进和导航等专有方法。

如果业务组件也要获得同一能力，可以使用 `createDlManagedComponent(rawComponent, options)` 包装，并在 `options.methods` 中注册专有行为。

## 选项悬停与主题预览

`DlDropdownMenu` 和 `DlSelect` 支持 `v-model:hoverValue="hoverValue"`（模板也可写作 `v-model:hover-value`）及 `@hover`，参数为 `string | null`。它表示可操作选项的悬停/键盘焦点，与 `modelValue` 和 `select` 独立。离开选项、失焦、关闭、禁用/移除选项、窗口失焦、页面隐藏和组件卸载时归零，无须宿主拼接多个退出事件。触屏仍通过点击确认选择。

主题选择器可监听 `hoverValue` 调用 `theme.setPreviewTheme(value)`，点击时调用 `theme.setTheme(value)`。`setPreviewTheme(null)` 恢复当前正式偏好；预览不写 `localStorage`，不改变 `themeOverride` 或系统模式。`activeTheme` 表示屏幕正在显示的主题，`previewTheme` 单独暴露临时值。
