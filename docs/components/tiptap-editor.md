# ATiptapEditor

`ATiptapEditor` 是基于 Tiptap 的表单级富文本编辑器，支持 HTML 和结构化 JSON 模型。它提供中后台常用的内容格式和表格编辑，并在存在 `FilePickerAdapter` 时复用 `AFilePicker` 插入或替换图片、视频和音频。

素材选择与更换弹窗沿用 [AFilePicker 的稳定高度与响应式分页](./file-picker.md#布局与分页)，按可用空间自动确定每页数量；文件库中的 4:3 图片框完整显示展示源，不影响插入正文后的图片尺寸或媒体布局。

## 使用

```vue
<script setup lang="ts">
  import { ref } from 'vue';
  import { ATiptapEditor } from '@admin9-labs/admin9-ui';

  const content = ref('<p>初始内容</p>');
</script>

<template>
  <ATiptapEditor
    v-model="content"
    placeholder="请输入正文"
    :max-length="10000"
    :max-height="560"
    default-image-display="block"
  />
</template>
```

若应用已经通过 `app.use(Admin9UI, { fileService })` 注入文件服务，编辑器会自动显示图片、视频和音频按钮；也可在使用点通过 `service` prop 覆盖。未提供服务时只隐藏三个文件按钮，不影响其他编辑能力。

文件服务默认只需实现 `list()`。若需要在某一类 Picker 中上传，显式开启对应的 `canUploadImage`、`canUploadVideo` 或 `canUploadAudio`，并为 service 提供 `upload()`。

## 图片粘贴与拖拽

设置 `canUploadImage=true` 且文件服务实现 `upload()` 后，可粘贴截图或从文件管理器拖入 PNG、JPEG、GIF、WebP 图片。默认仍关闭上传。HTML 和 JSON 模式使用相同流程，上传完成的图片可继续调整大小、对齐和替代文字。

图片先在插入位置显示预览，最多并发上传三张；提供进度的服务显示百分比，否则显示加载状态。普通失败可原位重试或删除；adapter 明确拒绝图片类型或格式时不可重试，应删除后更换图片。多图按输入顺序排列。删除或撤销未完成图片会取消上传，晚到响应不会将其重新插入；重做已成功图片使用正式地址，不再次上传。只读／禁用切换会取消在途请求，恢复编辑后可以重试或删除未完成项。

已有地址的图片在实际加载失败时显示“图片加载失败”和“重新加载”，等待加载或懒加载本身不会被视为失败。编辑时可从“图片操作”选中该图，再用媒体浮层替换或删除。重载只刷新显示，不修改图片地址、正文和撤销记录。

上传沿用 `FileUploadOptions`，图片使用 `fileTypes: ['image']`、`groupId: null`，并传入进度回调和 `AbortSignal`。adapter/后端识别真实类型并校验允许集合，不再读取旧的 `fileType` 参数；迁移要求见[文件服务迁移](./file-service-migration.md)。结果须有非空 ID、正确图片类型、就绪状态和 HTTP(S) 或相对 URL。`blob:`、base64、上传任务 ID 和本地文件对象不会写入公开 HTML／JSON。本组件当前采用即时上传，不提供保存时提交 base64 的模式。

adapter 抛出 `FileUploadRejection` 中的 `unsupported-file-type` 或 `unsupported-file-format` 时，编辑器沿用 `image-upload-error` 的 `unsupported-image` 原因并保留原始 `cause`；节点提示和 toast 均指引删除后更换图片，撤销、重做不会重新请求该拒绝任务。未知错误仍按普通上传失败处理。

消费方应监听 `image-upload-state-change`，并在提交时再次调用 `getImageUploadState()`。`pending`、`uploading`、`failed` 任一非零时，`canSave=false`；用户等待、重试或删除未完成图片后才能保存。`canSave` 只表示图片任务是否完成，不代替业务表单校验。`getHTML()`、`getJSON()` 与模型事件仍可读取已完成内容，消费方不能以拿到内容代替状态检查。

```vue
<ATiptapEditor
  ref="editor"
  v-model="content"
  :service="fileService"
  :can-upload-image="true"
  @image-upload-state-change="uploadState = $event"
/>
<a-button :disabled="!uploadState.canSave" @click="save">保存</a-button>
```

`save()` 中先检查 `editor.getImageUploadState().canSave`，再读取内容提交。初始化也会发送状态事件。真正的外部文档替换、清空和卸载会取消任务；相同内容的模型回写不会中断上传。

清空或替换正文后，撤销可恢复已取消图片的占位，并通过重试重新上传。为支持撤销，当前编辑器会保留对应本地文件任务；占位离开正文时释放临时预览地址，卸载时清理全部任务。只读／禁用期间不可重试或删除，恢复编辑后操作重新可用。

## 外部内容、链接和附件

图文粘贴优先使用剪贴板 HTML，保留支持的段落、列表、表格与安全图片地址，不将剪贴板文件重复追加。安全的网页图片保留外链，不自动转存；`file:`、不可访问的 `blob:`、base64 及 Word 本地图片引用会跳过并报告一次 `paste-warning`。编辑器底部会保留遗漏图片数量和“请从原文件补充”的提示，直到关闭或替换正文。不解析 RTF 图片，也不承诺 Word／网页像素级还原。

超限粘贴只会截取本次粘贴的普通段落或标题文字，不删除原有正文，并持续提示“本次粘贴未完整插入”。无法安全截断的列表、表格或自定义结构会整次拒绝，保留原文与选区，并提示缩短后重试。提示不写入 HTML／JSON，也不产生撤销记录。粘贴后立即撤销可恢复粘贴前的正文和选区；重做恢复实际接受的内容。未导入的图片或被截去的来稿需从原文件重新补充，撤销不能恢复这些尚未进入正文的内容。

标准 `tbody`／`thead`／`tfoot` 和 `colgroup` 可在严格内容检查下导入，section 不新增文档层级，未知标签仍按严格规则拒绝。Excel 提供的 HTML 表格可直接粘贴；已有表格中的单元格粘贴沿用 Tiptap 行为。纯文本制表符不会自动转换成表格。需要 TSV 时，在插入表格面板选择“粘贴表格数据”，粘贴制表符分列、换行分行的数据，确认行列数后插入。空单元格会保留，公式作为普通文字。

表格插入被字符限制等规则拒绝时，弹窗和输入草稿会保留，并提示重试；不会把未插入的内容视为成功。

链接面板支持显示文字、地址、打开和移除；无选区时也能插入链接。选中文字后粘贴 URL 可直接设置链接。正文中的“插入附件”复用文件选择器，接受 `document / archive / other`，以文件名作为普通链接插入，可多选；不包含附件卡片、鉴权下载或预览服务。`canUploadAttachment` 默认 `false`，仅控制附件弹窗上传。

## 工具栏与操作提示

默认工具保留完整，按段落、文字格式、列表／链接与格式操作、媒体／表格、对齐和撤销／重做分组。窄幅时分组和组内控件自然换行，保持键盘可达，不隐藏默认工具。

文章页可设置 `toolbar-layout="compact"`。历史与格式操作、文字格式、段落排版和内容插入依次从左向右排列，按钮按内容占宽，相邻的同类工具一起自然换行；单组宽于容器时组内也可换行。对齐按钮显示当前方向，点击可选择其他方向。加粗、斜体、下划线、删除线与文字颜色都有独立按钮。跨格式选择时，段落和字号框显示选区末端内容的格式。`toolbar-extra` 中的业务按钮单独排在最后一组，靠所在行右端对齐，空间不足时自然换行。字号框显示光标处的实际字号，选择「跟随段落」可移除手动设置的字号。紧凑工具栏的首行缩进可一键切换：选区含不同缩进时，第一次点击统一为两字符，再次点击取消缩进。行距和字距菜单直接展示数值。工具栏宽度小于 640px 时，组间只保留间距。

紧凑工具栏统一使用 Arco 的 `size="small"`。纯图标按钮把图标放在 `#icon` 插槽，普通、选中、禁用和混合选区使用同一点击区域。含文字或下拉箭头的按钮采用相同高度，宽度随内容变化。业务扩展可沿用下例接入。

```vue
<ATiptapEditor v-model="articleBody" toolbar-layout="compact">
  <template #toolbar-extra="{ disabled, readonly }">
    <a-button type="text" size="small" aria-label="导入 Word" :disabled="disabled || readonly" @click="openImport">
      <template #icon><icon-import /></template>
    </a-button>
  </template>
</ATiptapEditor>
```

由页面实现 `openImport` 和导入对话框。无需扩展时可省略整个插槽。

要把同一套格式工具栏放到正文之外，可传入宿主元素。工具栏根据宿主中的实际可用宽度换行，正文选区和撤销历史仍归当前编辑器所有。`toolbar-extra` 随工具栏一起移动。宿主可使用响应式模板 ref，目标替换时工具栏随之移动，目标清空时回到原位。外置时工具栏底边框由宿主绘制。设置 `:toolbar-split="false"` 可在内置和外置布局中隐藏组间竖线并保留组间距。

```vue
<script setup lang="ts">
  import { ref } from 'vue';
  import { ATiptapEditor } from '@admin9-labs/admin9-ui';

  const toolbarHost = ref<HTMLElement | null>(null);
  const body = ref('');
</script>

<template>
  <header><div ref="toolbarHost" /></header>
  <ATiptapEditor v-model="body" toolbar-layout="compact" :toolbar-target="toolbarHost" />
</template>
```

格式刷显示简短状态“已复制格式，请选择目标文字”，并保留“应用格式”和“取消格式刷”。“格式刷操作帮助”可通过鼠标、触摸或键盘展开：鼠标选完目标文字自动应用，键盘选完按 `Enter`，触摸选完点“应用格式”；`Esc` 取消并返回正文。展开帮助不会应用格式或更改内容。

粘贴表格输入框提示“粘贴从 Excel 等表格复制的内容”，接受制表符分列、换行分行的数据。宿主语言同步、业务保存状态及错误映射要求见[体验接入要求](./experience-integration.md)。

## 文字格式与表格操作

紧凑工具栏的文字颜色（A）和背景高亮（ab）各带选色箭头。图标和箭头组成一个按钮，点击任意位置都可打开色板。最近使用的颜色可以在色板首行再次选取。基本色和最近使用的色块点击即应用，「更多颜色」和 HEX 输入通过确认应用。两个工具各自记录最近使用的颜色，清除按钮只移除当前工具对应的样式。

默认工具栏提供完整 Arco 文字色与高亮取色面板，保留 22 个彩色预设和 11 个灰阶预设、自定义颜色输入，以及默认／12／14／16／18／20／24／28／32／36／48px 字号。默认工具栏在选区存在多个值时显示混合格式，不勾选具体值；无选区时作用于后续输入。混合颜色需要主动选择或输入新颜色才能应用，当前选区状态与待应用颜色分别展示。“恢复默认文字颜色”移除显式颜色，“取消高亮”移除高亮标记；没有高亮和使用默认色的高亮是两种状态。显式色在暗色主题下仍保持原色。非预设字号回落为继承值，任意 CSS 样式不在保存契约内。

标题类型与字号独立显示：H2 配合“默认”继承标题样式，H2 配合 14px 表示显式字号覆盖。更换标题不自动清除文字格式；恢复默认字号只移除字号。创建菜单提供正文、H1、H2、H3，已有 H4–H6 准确显示且继续可编辑；代码块可转为正文或标题。

默认布局按编辑器容器宽度调整。撤销与重做位于首行右侧，文字与插入菜单使用单层结构；窄容器内的段落菜单直接显示对齐、列表、引用、首行缩进、行距、字间距。英文或放大后可以继续换行，不通过横向滚动寻找操作。

| 容器宽度 | 主工具栏布局 |
| --- | --- |
| ≥960px | 正文／字号；粗体、斜体、下划线、删除线、文字色、高亮、格式刷、清除；对齐、列表、引用、排版；链接、图片、表格、插入；撤销／重做 |
| 640–959px | 首行：正文／字号、粗体、斜体、下划线、文字色、高亮、撤销／重做。第二行：文字、对齐、列表、引用、排版、链接、图片、表格、插入 |
| <640px | 首行：正文／字号、撤销／重做。第二行：粗体、斜体、下划线、文字色、高亮、文字。第三行：段落、链接、图片、插入 |

“文字”包含删除线、格式刷、清除文字格式；“插入”包含附件、视频、音频、分隔线，窄容器另含表格。入口继续受现有属性和文件服务能力控制。打开菜单不修改正文；离散选项应用后返回原选区，颜色和链接输入需确认应用。取消或 Esc 放弃草稿并返回触发按钮，外部点击放弃草稿且保留点击位置的焦点。

首行缩进的“默认／不缩进／缩进 2 字符”分别保留继承、写入 `0em`、写入 `2em`，适用于段落和标题，包括列表、引用、表格中的兼容文本块。`2em` 仍相对于块基础字号：将整段文字显式设为 24px 不会同步改变块基础字号或缩进距离。整段字号与缩进联动不属于本轮实现；不会通过固定像素换算改写已有内容。

“清除文字格式”移除基础文字标记、行内代码、颜色、高亮、字距和字号，保留链接、图片、表格及列表结构；支持撤销。系统纯文本粘贴快捷键保留换行而不带入富文本格式。

表格内选中可合并的矩形单元格区域可执行合并；有跨行／跨列的单元格可拆分。操作不可用时禁用，内容和有效列宽按 Tiptap 表格规则保留；支持撤销和 HTML／JSON 回填。

## JSON 模型使用

`value-format` 同时约定 `v-model` 的输入与输出格式，默认 `html`，现有 HTML 用法无需修改。

```vue
<script setup lang="ts">
  import { ref } from 'vue';
  import { ATiptapEditor, type TiptapDocument } from '@admin9-labs/admin9-ui';

  const content = ref<TiptapDocument>({
    type: 'doc',
    content: [{ type: 'paragraph', content: [{ type: 'text', text: '初始内容' }] }],
  });
</script>

<template>
  <ATiptapEditor v-model="content" value-format="json" />
</template>
```

JSON 模式接收完整的 Tiptap 文档对象，不接收字符串化 JSON 或节点数组。可用 `{ type: 'doc', content: [] }` 初始化空内容；省略模型也会初始化为空编辑器，且不会主动触发模型更新。清空后输出编辑器原生空文档对象，不输出 `''` 或 `null`。

保存时可将对象交给应用的数据层；如果存储为字符串，回填前先 `JSON.parse()`。外部更新应整体替换模型对象，不支持直接修改其深层字段。相同文档的副本不会重置选区或撤销记录；外部回填不触发 `update:modelValue` 和 `change`。组件不会修改输入对象，事件与 `getJSON()` 返回独立快照。

`valueFormat` 在实例创建时确定。需要更换格式时，先用 `getHTML()` 或 `getJSON()` 获取目标格式内容，再同时更新模型、格式和组件 `key`，以重建实例。重建会重置选区和撤销历史。

JSON 使用本组件当前 Tiptap schema，支持现有文字标记、表格以及 `blockImage`、`inlineImage`、`video`、`audio` 媒体节点。有效表格的合并单元格与列宽、媒体尺寸与对齐会在保存和回填时保留。这不是跨编辑器通用 JSON 格式；其他编辑器的数据或未注册的扩展节点不能直接回填。JSON 输入直接按 schema 处理，不通过 HTML 中转。

包入口导出 `TiptapValueFormat`、`TiptapDocument`、`TiptapContentError`。`ATiptapEditorProps` 默认对应 HTML，可用 `ATiptapEditorProps<'json'>` 描述 JSON 模式，此时必须提供 `valueFormat: 'json'`；组件事件参数随格式推断。使用 `h()` 编写 JSON 组件时，可显式指定 `h(ATiptapEditor<'json'>, { valueFormat: 'json', modelValue: content })`。实例 ref 继续支持 `ref<InstanceType<typeof ATiptapEditor>>()`，可调用 `focus()`、`clear()`、`getHTML()` 和 `getJSON()`。

## Props

| 属性                  | 类型                       | 默认值              | 说明                                               |
| --------------------- | -------------------------- | ------------------- | -------------------------------------------------- |
| `valueFormat`         | `'html' \| 'json'`         | `'html'`            | 模型输入和输出格式；实例创建时确定                 |
| `modelValue`          | `string \| TiptapDocument` | 空编辑器            | HTML 模式为字符串；JSON 模式为文档对象             |
| `placeholder`         | `string`                   | locale 文案         | 空内容占位符                                       |
| `disabled`            | `boolean`                  | `false`             | 禁用编辑和工具栏                                   |
| `readonly`            | `boolean`                  | `false`             | 只读展示并隐藏工具栏                               |
| `toolbarSplit`        | `boolean`                  | `true`              | 按当前布局显示组间竖线；设为 false 时始终隐藏       |
| `toolbarTarget`       | `HTMLElement \| null`      | 原位显示            | 格式工具栏的外部挂载元素                           |
| `toolbarLayout`       | `'default' \| 'compact'`   | `'default'`            | 按容器可用空间排列文章工具与扩展操作               |
| `minHeight`           | `number \| string`         | `240`               | 正文滚动区最小高度；数字按 px 处理                 |
| `maxHeight`           | `number \| string`         | `min(640px, 60dvh)` | 正文滚动区最大高度；数字按 px 处理                 |
| `maxLength`           | `number`                   | `0`                 | 最大字符数，`0` 表示不限                           |
| `showWordCount`       | `boolean`                  | `true`              | 是否显示字符统计                                   |
| `service`             | `FilePickerAdapter`        | 插件注入值          | 图片、视频和音频文件浏览服务；启用上传时需上传能力 |
| `canUploadImage`      | `boolean`                  | `false`             | 图片素材弹窗是否允许上传                           |
| `canUploadVideo`      | `boolean`                  | `false`             | 视频素材弹窗是否允许上传                           |
| `canUploadAudio`      | `boolean`                  | `false`             | 音频素材弹窗是否允许上传                           |
| `canUploadAttachment` | `boolean`                  | `false`             | 附件弹窗是否允许上传                               |
| `canCreateGroup` | `boolean` | `false` | 在所有素材选择／更换弹窗开启一级／二级分组创建；要求 listGroups 和 createGroup，独立于上传开关 |
| `canDeleteFiles` | `boolean` | `false` | 在素材弹窗启用删除选中；要求 deleteFiles，不自动删除正文节点或检查引用 |
| `canMoveFiles` | `boolean` | `false` | 在素材弹窗启用移至分组；要求 listGroups 和 moveFiles，不修改正文 |
| `defaultImageDisplay` | `'block' \| 'inline'`      | `'block'`           | 新图片默认独占一行或跟随文字，不按素材尺寸推断     |

`maxLength` 可动态调整。降低限制时不会截断已有内容，但会阻止内容继续增长；提高限制或改为 `0` 后，新的限制会从下一次编辑立即生效。

正文会在 `minHeight` 与 `maxHeight` 之间自动增高，达到上限后改为内部滚动。主格式工具栏和字符统计位于滚动区外。选中媒体时，操作栏通过 Tiptap BubbleMenu 悬浮在当前可见媒体附近，不占据编辑器布局空间，也不会修改页面或正文滚动位置；顶部空间不足时会自动翻转，左右贴边时会自动收进正文可视边界。

主工具栏和媒体操作栏的普通操作使用中性颜色，Hover 使用浅灰背景；只有当前生效的格式、尺寸和对齐状态使用品牌色。禁用操作会弱化显示，删除保持危险色，切换型按钮仍通过 `aria-pressed` 暴露状态。

表格按钮打开 8 行 × 10 列的尺寸选择网格，初始为 1 行 × 1 列。悬停或方向键选择时实时预览尺寸，点击或按 Enter 插入，Esc 关闭。新表格默认使用普通单元格；光标位于表格内时，可在当前行列前后插入、删除当前行列、切换首行表头或删除整表。已有 HTML 中的 `table`、`thead`、`tbody`、`tr`、`th` 和 `td` 会解析为可编辑表格，并保留 Tiptap 支持的 `colspan`、`rowspan` 与列宽信息。表格在窄屏正文区内横向滚动。

## 清除文字格式与格式刷

“清除文字格式”移除选中文字的粗体、斜体、下划线、删除线、行内代码、颜色、字号、字距和高亮，保留链接、标题、列表、引用、对齐、表格和媒体。只有光标时，仅清除后续输入继承的文字格式，不修改原有文字或整段结构。

“格式刷”位于清除按钮旁。将光标放入来源文字或选中格式一致的文字，点击格式刷，再选择目标文字。鼠标选择完成后自动应用一次；键盘选择后按 Enter；触摸选择后点击提示区“应用格式”。所有方式均可通过“应用格式”显式完成。按 Esc、再次点击格式刷或点击“取消”退出。

格式刷覆盖粗体、斜体、下划线、删除线、文字颜色、字号、字距和背景高亮，来源未设置的格式会从目标移除。默认格式文字也可作为来源。复制的是显式文字格式，标题的默认大小等段落样式不会被复制；目标链接地址、标题级别、列表、引用、对齐、表格结构和媒体属性保持原样。

混合格式来源会提示重新选择；链接地址或段落类型不同不属于文字格式混合。行内代码和代码块不能作为来源或目标，涉及代码时整次操作不应用。空段落和媒体节点不能作为来源；目标需选择实际文字，支持跨段落、普通单元格文字选择及矩形单元格选区。无效目标允许重新选择。

每次格式应用可独立撤销、重做。激活、取消和应用相同格式不产生内容更新。格式刷仅在当前实例内有效；离开组件、窗口失焦、使用其他编辑工具、输入或文档变化（包括图片上传完成）、清空、切换禁用／只读、组件停用或卸载时会取消。组件内部焦点转移、选区移动和滚动不取消。第一版不提供连续刷或跨编辑器复制。

HTML 与 JSON 模型均支持格式刷，继续使用原有内容更新事件及保存回填方式，无需额外配置或数据迁移。

## 媒体节点

- 独占一行的图片：新插入时按素材自身宽度显示，小图不会主动放大，大图会等比例收进编辑区；提供小、中、大、铺满快捷项，桌面仍可等比拖动微调。调整尺寸后可通过独立的“重置大小”恢复默认显示规则；同时支持左中右对齐、图片替代文字、改为跟随文字、替换和删除。
- 跟随文字的图片：用于表情或小图标，提供小图标、标准图标、大图标、超大图标快捷项并按文字基线排列；支持改为独占一行、图片替代文字、替换和删除。
- 视频：提供小、中、大、铺满快捷项，桌面仍可等比拖动微调；调整后可重置为默认铺满，并支持左中右对齐、替换和删除。
- 音频：在可编辑状态下操作原生播放器会同时选中音频并打开悬浮操作栏，不取消或替代播放、暂停、进度和音量等原生行为。悬浮栏提供小播放器、标准播放器、铺满编辑区三档宽度，以及左中右对齐、替换和删除；默认标准播放器并左对齐。音频不提供高度或自由缩放，移动端会自动铺满编辑区，避免播放控件被压缩。

媒体始终插入当前选区。编辑器显式要求 `AFilePicker` 返回完整 `FileItem`，并在写入 Tiptap 前逐项复核类型与 URL：混合选择中的有效项仍会插入，被拒项通过界面反馈和 `media-error` 事件报告；全部无效时不执行插入命令。替换只接受一个完全有效且与当前节点同类型的文件。独占一行的媒体之后使用 Gap Cursor 保持可继续输入，连续插入不会覆盖上一个节点，也不会为此向 HTML 写入尾随空段落。文档开头的空段落紧邻独占图片、视频或音频时，可在该空段落中按退格删除空行并将媒体上提；包含空格或其他字符的段落仍按普通内容删除。超高媒体以媒体 DOM 与正文滚动视口的可见交集作为 BubbleMenu 锚点，完全滚出时隐藏、重新进入时恢复。图片替代文字通过 Popover 按需编辑。移动端隐藏拖动柄，以尺寸预设作为主要调整方式；悬浮操作栏使用受正文宽度约束的单行分组，可横向访问全部操作。

界面只显示上述操作结果名称，不向普通用户展示 CSS 尺寸或节点术语。图片和视频始终保持比例且不超过编辑区宽度；拖动和外部 HTML 中的超限尺寸都会收敛到 100% 以内。内部序列化契约保持稳定：独占一行的图片使用 `data-display="block"`、`data-width`、`data-align`；跟随文字的图片使用 `data-display="inline"`、`data-size`；视频使用百分比 `data-width` 和 `data-align`；音频使用 `compact | standard | full` 的 `data-width` 与 `data-align`。重新解析 HTML 会恢复布局，输入中的任意 `style`、无效枚举值和不安全 URL 不会进入规范化输出。

## Events

| 事件                        | 参数                         | 说明                                 |
| --------------------------- | ---------------------------- | ------------------------------------ |
| `update:modelValue`         | `string` 或 `TiptapDocument` | 内容变化；参数与 `valueFormat` 对应  |
| `change`                    | `string` 或 `TiptapDocument` | 内容变化；参数与 `valueFormat` 对应  |
| `focus`                     | 无                           | 编辑区获得焦点                       |
| `blur`                      | 无                           | 编辑区失去焦点                       |
| `media-error`               | `TiptapMediaError`           | 素材校验拒绝或编辑器命令失败         |
| `content-error`             | `TiptapContentError`         | 模型格式不匹配或 JSON 文档结构非法   |
| `image-upload-state-change` | `TiptapImageUploadState`     | 图片排队、上传、失败数量及 `canSave` |
| `image-upload-error`        | `TiptapImageUploadError`     | 图片来源、文件、原因及可选底层错误   |
| `paste-warning`             | `TiptapPasteWarning`         | 跳过图片的原因及数量                 |

`TiptapMediaError` 包含 `operation`、`mediaType`、`reason`、`attemptedItems` 和 `rejectedItems`；底层命令抛错时还包含 `cause`。`invalid-selection` 可能伴随部分成功，应用应以 `rejectedItems` 判断被跳过的素材；`command-failed` 表示本次有效素材未能写入或替换。

`TiptapContentError` 包含 `phase: 'initial' | 'update'`、`reason: 'format-mismatch' | 'invalid-document' | 'transaction-rejected'` 及可选的 `cause`。格式不匹配、未知节点或非法文档结构会拒绝整次输入：初始化失败保持空编辑器，外部更新失败保留原内容；均不回写空值，不自动弹提示。属性按现有允许值规范化，不安全媒体节点剔除，不安全链接移除标记并保留文字。应用可监听事件提供自己的错误反馈。扩展或字数限制拒绝回填事务时，组件报告 `transaction-rejected`，暂停编辑和模型回写，直到成功同步外部内容。替换正文后，撤销和重做只作用于新正文。

## 实例方法

| 方法                    | 返回                     | 说明                              |
| ----------------------- | ------------------------ | --------------------------------- |
| `focus()`               | `boolean \| undefined`   | 聚焦编辑区                        |
| `clear()`               | `boolean \| undefined`   | 清空内容并触发模型更新            |
| `getHTML()`             | `string`                 | 获取当前 HTML；空文档返回空字符串 |
| `getJSON()`             | `TiptapDocument`         | 获取当前文档的独立 JSON 快照      |
| `getImageUploadState()` | `TiptapImageUploadState` | 获取独立的图片任务状态快照        |

两种模式均可调用 `getHTML()` 和 `getJSON()`。`clear()` 的事件参数遵循当前模型格式。

## 安全边界

全部媒体节点只接受 HTTP(S) 或相对 URL。视频和音频序列化时固定输出 `controls` 和 `preload="metadata"`，不会保留 `autoplay`。视频保留安全的 `poster` 封面 URL，音频不接受 `poster`。素材类型不匹配、`url` 为空或协议不安全时，编辑器不会插入或替换该素材。

通过素材库插入或替换视频时，编辑器使用所选文件的安全 `FileItem.thumbnail` 作为 `poster`。缩略图缺失或地址不安全时，视频仍可正常插入或替换，且不会沿用旧封面。

编辑器会按 Tiptap schema 解析输入，但不代替服务端内容安全策略。HTML 和 JSON 都需要服务端校验；应用在公开页面渲染保存或转换得到的 HTML 前，仍需按自身允许标签、属性和 URL 协议执行可信 HTML 清洗。

新增文字格式需要消费方清洗和渲染端允许相应的 `span`、`mark` 以及白名单颜色／字号属性。组件侧回填通过不等于消费方最终页面样式已验证。

## 表单与公开实例契约

disabled 继承 Arco Form，readonly 保留阅读及媒体播放；编辑、上传、工具栏和媒体操作共享同一禁用边界。外层字段的 input/change/focus/blur 校验与编辑操作衔接，状态切换本身不发出模型更新或 change。

公开类型 `ATiptapEditorExposed` 包含 focus、clear、getHTML、getJSON、getImageUploadState、cancelImageCrop。valueFormat 是实例创建时的文档格式，切换 HTML／JSON 格式需重建实例；普通模型回显不重建编辑器。组件使用 minHeight/maxHeight 定义画布，不提供整体 size。class/style 和原生根属性附在编辑器根节点。

focus/clear 返回 Tiptap 命令的布尔结果；编辑器尚未就绪时返回 undefined。内部工具栏和文件选择控件不提前触发正文的 change 校验，只有正文实际更新才校验该字段；首次渲染即提供 readonly/disabled/invalid 的 ARIA 状态。


## 段落与文字间距

paragraph 与 heading（H1–H6）的 `firstLineIndent` 接受 `null`（继承，不输出）、`'0em'`、`'2em'`，HTML 对应 `text-indent`；导入的字符串 `0`、`0px`、`0em` 归一为 `'0em'`，不支持的值归为 null。`2em` 按所在块元素字号计算，不随行内文字字号变化。HTML 导入、粘贴与 JSON 回填使用相同的缩进值约定；旧 JSON 缺少字段时补 null，无需迁移。

缩进适用于列表、引用、表格内部的 paragraph/heading，不设置在容器、代码块、块媒体或分隔线上。null 与显式 `'0em'` 混选时视为混合格式。普通 Enter 中间拆块及标题末尾转段落继承缩进；标题开头插入的前置空正文使用默认缩进，原标题保持原值。空列表、空引用退出沿用原生行为；格式刷仅复制文字格式。正文／标题转换逐块保留缩进、行距和对齐，并跳过父容器不允许的转换，不提升或拆除列表。代码块可通过此菜单转为正文或标题。标题菜单仍只提供 H1–H3。

paragraph/heading 的 `textAlign` 支持 `justify`，末行保持浏览器常规 `auto` 行为，不改变空白内容。媒体仍只支持左／中／右对齐。`lineHeight` 接受 `null | '1' | '1.5' | '2'`，输出无单位 `line-height`。textStyle 的 `letterSpacing` 接受 `null | '0px' | '1px' | '2px'`，输出 span `letter-spacing`。默认值与显式零分开保存。Enter 继承显式格式，Shift+Enter 在同段换行；清除文字格式不改变段落行距、缩进或对齐。文字颜色和背景高亮使用 Arco 完整取色器，支持色相、Hex/RGB 输入和系统预设色；点击“应用”确认，“默认颜色”清除对应颜色。36px、48px 可导入、选择、复制和输出。

默认工具栏的取色草稿在点击“应用”前不会写入正文；外部替换正文或调用 `clear()` 时，取色面板及未应用草稿一并清除。正常编辑的模型回传不会清除草稿。

## 应用扩展与文章投影

`additionalExtensions?: Extensions` 只在实例初始化注册；可信应用扩展可在 Tiptap `onCreate/onDestroy` 中绑定校对 decorations 和业务局部事务，不需要额外获取 Editor 的组件事件。只允许普通 Extension，禁止新增或覆盖内置节点、mark、属性和上传私有节点。新增全局属性只能声明在 `doc`，且每个属性必须有会在非法值时抛错的 `validate(value)` 函数。组件独占整体内容回填；扩展不要调用整体 `setContent`。

HTML 模式使用 `documentAttributes?: Record<string, unknown>` 和 `update:documentAttributes`，只接受注册过且通过校验、可用于 JSON 快照的根属性；输入、schema 对象默认值和输出事件均隔离嵌套引用。应用应在同一 Vue 更新批次设置 HTML 与根属性；组件一次事务原子回填，不发 change、不进入用户历史。原样回写编辑器输出的 HTML 会保留输入中的空格和光标位置，根属性仍独立校验。JSON 模式使用 `modelValue.attrs`，不能另传 `documentAttributes`。扩展列表和 valueFormat 均不能在已有实例中动态更换。

`toolbar-extra` 插槽提供 `{ disabled, readonly }` 上下文；`content-before`、`content-after` 在组件自有的单滚动区内投影标题、封面等应用内容。`scrollViewportChange(viewport: HTMLElement | null)` 在实际滚动容器挂载及卸载时通知应用。工具栏可用 `showHighlight`、`showAudio`、`showAttachment` 隐藏相应入口，默认均为 true，解析和输出能力继续保留。

## 正文图片再次裁剪

选中图片后，可从布局和显示宽度菜单调整排版；裁剪、替换和桌面对齐保留直接入口，替代文字与删除位于“更多操作”。窄容器将对齐收为下拉，工具栏按组换行。

配置 `imageCrop?: TiptapImageCropOptions`，并启用 `canUploadImage` 且服务有 `upload` 时，块图和行内图操作栏出现裁剪入口。配置复用 `ImageCropOptions` 的 source/output 限制，另外要求 `readSource({ src, signal }): Promise<File>`，由应用读取当前图片的字节；组件不内置鉴权请求，不将 URL 伪造成素材项传给 `readOriginal`。

`aspectRatioMode?: 'free' | 'original'` 默认自由裁剪，可选择保持当前图片原比例。仅支持按字节识别的静态 JPEG/PNG；GIF、APNG 和 WebP 不裁剪。GIF 仍沿选择、上传、粘贴、拖拽及块图／行内图原路径保存动画，不新增文件类型或转换动画。

裁剪生成新 File 后调用现有 `service.upload`。成功只替换发起节点的 src，保留 alt、布局和 marks，不覆盖、删除原资源；下一次基于当前图。成功产生一个独立撤销步骤，重做不重传。事务映射跟踪目标，删除、替换、切文档、禁用和卸载会使迟到结果无效。`cancelImageCrop()` 同步取消会话，应用切换业务文档时也可主动调用。

`imageCropError({ phase: 'read' | 'crop' | 'upload' | 'commit', cause })` 是独立裁剪错误事件。`TiptapImageUploadState.cropCommitPending?: boolean` 仅从确认开始编码到上传校验、正文替换和同步模型输出完成期间为 true；读取预览不占用保存忙状态。`canSave` 同时检查原上传任务与该字段。裁剪失败保留合法旧图并解除忙状态，不增加正文上传的 failed 数量；编码失败可在对话框重试，上传失败可重新打开裁剪。消费方继续以 `canSave` 决定保存能力。

编辑器自行显示读取、应用裁剪和失败反馈，同时继续发出上述事件。扩展通过追加事务移动原图位置时，裁剪仍作用于原图。扩展拒绝替换事务时，组件报告 `commit` 错误，可重新裁剪。读取失败可重新尝试，上传失败可重新裁剪；不会缓存上次裁剪文件用于重传。目标被删除或替换、文档回填或会话取消后，原目标的重试入口失效。
