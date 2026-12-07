<script setup lang="ts">
  import { computed, reactive, ref, watch } from 'vue';
  import type { TableColumnData } from '@arco-design/web-vue';
  import AuditAcceptance from './audit-acceptance.vue';
  import ImagePickerAcceptance from './image-picker-acceptance.vue';
  import TiptapImportExample from './tiptap-import-example.vue';
  import ChatAcceptance from './chat-acceptance.vue';
  import {
    ACoverPicker,
    ACoordinatePicker,
    AFilePicker,
    AFileUploader,
    AFilterForm,
    AIconPicker,
    AProTable,
    ATiptapEditor,
    type FileItem,
    type FileUploadBatchResult,
    type FilePickerAdapter,
    type FileType,
    type CoverPickerValue,
    type CoverPickerSize,
    type CoordinateSelection,
    type CoordinateValue,
    type ProTableAction,
    type ProTableDataChange,
    type TiptapDocument,
    type TiptapImageUploadState,
    type TiptapImageCropOptions,
  } from '../src';
  import { type AcceptanceState } from './fake-acceptance-utils';
  import createFakeFilePickerService from './fake-file-picker-service';

  const auditFocused = new URLSearchParams(window.location.search).has('audit');

  interface TableRow {
    id: number;
    name: string;
    owner: string;
    status: 'ready' | 'draft' | 'blocked';
    updatedAt: string;
  }

  interface TableQuery {
    page: number;
    pageSize: number;
    keyword?: string;
  }

  interface FilterModel {
    workOrderNo: string;
    title: string;
    type?: string;
    priority?: string;
    createdAt?: string[];
    status?: string;
    assignee?: string;
    customer?: string;
    keyword: string;
  }

  const createFilterModel = (): FilterModel => ({
    workOrderNo: '',
    title: '',
    type: undefined,
    priority: undefined,
    createdAt: undefined,
    status: undefined,
    assignee: undefined,
    customer: undefined,
    keyword: '',
  });

  const stateOptions: { label: string; value: AcceptanceState }[] = [
    { label: '正常', value: 'normal' },
    { label: '加载', value: 'loading' },
    { label: '空数据', value: 'empty' },
    { label: '失败', value: 'error' },
  ];
  const rows: TableRow[] = [
    { id: 101, name: '组件契约', owner: 'UI Core', status: 'ready', updatedAt: '2026-08-09 09:40' },
    { id: 102, name: '类型声明', owner: 'Package', status: 'ready', updatedAt: '2026-08-09 09:32' },
    { id: 103, name: '样式入口', owner: 'Theme', status: 'draft', updatedAt: '2026-08-09 09:18' },
    { id: 104, name: 'Locale 入口', owner: 'I18n', status: 'ready', updatedAt: '2026-08-09 09:02' },
    { id: 105, name: '消费构建', owner: 'Release', status: 'blocked', updatedAt: '2026-08-09 08:56' },
    { id: 106, name: '浏览器验收', owner: 'QA', status: 'draft', updatedAt: '2026-08-09 08:45' },
  ];

  const columns: TableColumnData[] = [
    { title: '编号', dataIndex: 'id', width: 88 },
    { title: '检查项', dataIndex: 'name' },
    { title: '责任域', dataIndex: 'owner', width: 120 },
    { title: '状态', dataIndex: 'status', slotName: 'status', width: 100 },
    { title: '更新时间', dataIndex: 'updatedAt', width: 168 },
  ];
  const tableState = ref<AcceptanceState>('normal');
  const singleFilter = reactive(createFilterModel());
  const weightedFilter = reactive(createFilterModel());
  const ratioFilter = reactive(createFilterModel());
  const partialFilter = reactive(createFilterModel());
  const lastWeightedSearch = ref('尚未查询');
  const multipleFilter = reactive(createFilterModel());
  const collapsibleFilter = reactive(createFilterModel());
  const tableError = ref(false);
  const tableLoading = ref(false);
  const tableDataSummary = ref('等待有效数据');
  const selectedKeys = ref<(string | number)[]>([]);
  const tableActions: ProTableAction<TableRow>[] = [
    {
      label: '定位',
      permissions: 'table.select',
      onClick: (record) => {
        selectedKeys.value = [record.id];
      },
    },
  ];
  const tablePermission = (permission: string) => permission === 'table.select';
  const recordTableData = ({ page, pageSize, total }: ProTableDataChange<TableRow>) => {
    tableDataSummary.value = `第 ${page} 页 · 每页 ${pageSize} 条 · 共 ${total} 条`;
  };
  const iconValue = ref('icon-apps');
  const iconMode = ref<'normal' | 'readonly' | 'disabled'>('normal');
  const coordinateValue = ref<CoordinateValue>({ latitude: 27.894504, longitude: 102.264449 });
  const coordinateMode = ref<'normal' | 'readonly' | 'disabled'>('normal');
  const lastCoordinateEvent = ref('等待选择');
  const tencentMapApiKey = import.meta.env.VITE_TENCENT_MAP_KEY || '';
  const editorMode = ref<'normal' | 'readonly' | 'disabled'>('normal');
  const chatFocused = new URLSearchParams(window.location.search).get('component') === 'chat';
  const tiptapFocused = new URLSearchParams(window.location.search).get('component') === 'tiptap-editor';
  const compactPreview = tiptapFocused && new URLSearchParams(window.location.search).get('layout') === 'compact';
  const externalToolbar = ref(compactPreview && new URLSearchParams(window.location.search).get('toolbar') === 'external');
  const toolbarHost = ref<HTMLElement | null>(null);
  const editorWidth = ref(externalToolbar.value ? 1120 : 880);
  const showEditorExtra = ref(true);
  const toolbarSplit = ref(true);
  const editorScenario = ref<'article' | 'acceptance'>('article');
  const showAllEditorTools = computed(() => !compactPreview || editorScenario.value === 'acceptance');
  const articleValue = ref(
    [
      '<h1>把活动照片整理成一篇清晰的图文记录</h1>',
      '<p>一场活动结束后，照片往往散落在不同人的手机和文件夹里。与其把所有图片依次放进正文，不如先确定一个主题，再用文字和画面还原当天最值得记住的片段。</p>',
      '<h2>先理清内容，再挑选照片</h2>',
      '<p>从活动的起因、现场的变化和参与者的感受入手，写下三个最想告诉读者的要点。每个要点配一到两张照片，让读者既能看见全貌，也能注意到人物与细节。</p>',
      '<img src="/media-board.png" alt="按主题归类的素材面板示意" data-display="block" data-width="75%" data-align="center">',
      '<p>整理素材时，可以按内容分组，并为选中的照片补充简短说明。相似的画面只保留最能表达主题的一张，避免重复占用阅读空间。</p>',
      '<h2>让每张图片都有作用</h2>',
      '<ul><li><p><strong>交代环境：</strong>用一张全景照片说明活动在哪里发生。</p></li><li><p><strong>呈现过程：</strong>选择能看清动作和人物关系的画面。</p></li><li><p><strong>留下细节：</strong>用作品、手部动作或现场表情补充故事。</p></li></ul>',
      '<table><tr><th><p>稿件环节</p></th><th><p>建议配图</p></th></tr><tr><td><p>活动开场</p></td><td><p>环境全景与参与者合影</p></td></tr><tr><td><p>现场过程</p></td><td><p>人物互动与作品细节</p></td></tr></table>',
      '<p>裁剪时先确定画面的重点，再去掉与主题无关的边缘。横图适合交代场景，竖图适合突出人物；同一组照片保持接近的显示宽度，阅读节奏会更稳定。</p>',
      '<h2>完成前，通读一次</h2>',
      '<p>检查标题是否准确，段落之间是否衔接自然，图片是否与相邻文字呼应。把过长的段落拆开，为不同内容加上小标题，让读者能快速找到感兴趣的部分。</p>',
      '<p>好的活动记录不必面面俱到。保留清楚的线索和具体的细节，就能让没有到场的人也理解这一天发生了什么。</p>',
    ].join('')
  );
  const manuscriptHTML = articleValue.value
    .replace('<h2>先理清内容，再挑选照片</h2>', '<p><strong>先理清内容，再挑选照片</strong></p>')
    .replace(
      '从活动的起因、现场的变化和参与者的感受入手',
      '<span style="color:#165dff;font-size:20px">从活动的起因</span>、<span style="color:#f53f3f">现场的变化</span>和参与者的感受入手'
    )
    .replace('写下三个最想告诉读者的要点', '<mark>写下三个最想告诉读者的要点</mark>');
  const previewManuscript = ref(manuscriptHTML);
  const manuscriptCopyStatus = ref('');
  const copyManuscript = async (kind: 'normal' | 'overLimit' | 'missingImage') => {
    let html = manuscriptHTML;
    if (kind === 'overLimit') html = `<p>${'活动记录应保留完整的现场信息。'.repeat(180)}</p>`;
    if (kind === 'missingImage') {
      html += '<p>现场作品与合影</p><img src="file:///source/portrait.png"><img src="file:///source/group.png">';
    }
    previewManuscript.value = html;
    const template = document.createElement('template');
    template.innerHTML = html;
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([template.content.textContent ?? ''], { type: 'text/plain' }),
        }),
      ]);
      manuscriptCopyStatus.value = '来稿已复制，请在正文中粘贴。';
    } catch {
      manuscriptCopyStatus.value = '浏览器未允许复制，请从下方来稿预览中选择并复制。';
    }
  };
  const acceptanceValue = ref(
    [
      '<h1>活动公告示例</h1>',
      '<p><span style="color:#f53f3f;font-size:20px">格式刷来源：红色大字</span></p>',
      '<p><a href="/notice"><strong><u>格式刷目标：带链接的粗体下划线</u></strong></a></p>',
      '<p>默认格式来源；<strong>混合格式粗体</strong>与普通文字；<code>行内代码不参与格式刷</code>。</p>',
      '<p>独占一行的图片用于正文视觉内容，跟随文字的图片 <img src="/media-layout.svg" alt="状态图标" data-display="inline" data-size="1.25em"> 可与文字保持基线。</p>',
      '<img src="/media-board.png" alt="素材面板" data-display="block" data-width="50%" data-align="left">',
      '<p>长正文验收段落一：正文先自动增高，到达上限后只在编辑器内部滚动。</p>',
      '<p>长正文验收段落二：主工具栏和字数统计始终位于正文滚动区之外，媒体操作使用不占布局的悬浮栏。</p>',
      '<p>长正文验收段落三：下面的高图用于检查在顶部、中部和底部选择时，悬浮栏都锚定当前可见区域。</p>',
      '<img src="/media-tall.png" alt="长内容工作流示意" data-display="block" data-width="100%" data-align="left">',
      '<p>高图之后的正文用于确认内部滚动能继续访问后续混排内容。</p>',
      '<blockquote><p>引用内容的首尾间距应保持紧凑。</p><p>多段引用仍需清晰分隔。</p></blockquote>',
      '<h2>检查清单</h2>',
      '<ul><li><p>单行列表保持紧凑</p></li><li><p>多段列表第一段</p><p>多段列表第二段</p><ul><li><p>嵌套列表</p></li></ul></li></ul>',
      '<h3>代码与分割线</h3>',
      '<pre><code>const editor = "ATiptapEditor";</code></pre>',
      '<hr>',
      '<video src="/media-motion.mp4" title="演示视频" data-width="75%" data-align="left"></video>',
      '<audio src="/media-tone.wav" title="演示音频" data-width="standard" data-align="center"></audio>',
      '<p>媒体之后仍可通过 Gap Cursor 继续输入，连续媒体不会生成空段落。</p>',
    ].join('')
  );
  const tiptapValue = computed({
    get: () => (editorScenario.value === 'article' ? articleValue.value : acceptanceValue.value),
    set: (value: string) => {
      if (editorScenario.value === 'article') articleValue.value = value;
      else acceptanceValue.value = value;
    },
  });
  const filePickerState = ref<AcceptanceState>('normal');
  const editorImageCrop: TiptapImageCropOptions = {
    source: { maxBytes: 20_000_000, maxPixels: 40_000_000 },
    output: { format: 'image/png', resize: { mode: 'max', longEdge: 1920 }, maxBytes: 10_000_000 },
    readSource: async ({ src, signal }) => {
      const response = await fetch(src, { signal });
      if (!response.ok) throw new Error(`Image read failed: ${response.status}`);
      const blob = await response.blob();
      return new File([blob], 'body-image.png', { type: blob.type });
    },
  };
  const htmlEditor = ref<InstanceType<typeof ATiptapEditor>>();
  const jsonEditor = ref<InstanceType<typeof ATiptapEditor>>();
  const htmlUploadState = ref<TiptapImageUploadState>({ pending: 0, uploading: 0, failed: 0, canSave: true });
  const jsonUploadState = ref<TiptapImageUploadState>({ pending: 0, uploading: 0, failed: 0, canSave: true });
  const savedHTML = ref<string | null>(null);
  const saveHTML = () => {
    if (!htmlEditor.value?.getImageUploadState().canSave) return;
    savedHTML.value = htmlEditor.value.getHTML();
  };
  watch(tiptapValue, () => {
    savedHTML.value = null;
  });
  watch(editorScenario, () => {
    htmlUploadState.value = { pending: 0, uploading: 0, failed: 0, canSave: true };
  });
  const jsonEditorKey = ref(0);
  const tiptapJSON = ref<TiptapDocument>({
    type: 'doc',
    content: [
      { type: 'paragraph', content: [{ type: 'text', text: 'JSON 内容可保存后回填，继续编辑。' }] },
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'JSON 格式刷来源', marks: [{ type: 'bold' }, { type: 'highlight', attrs: { color: null } }] },
        ],
      },
      {
        type: 'paragraph',
        content: [{ type: 'text', text: 'JSON 格式刷目标', marks: [{ type: 'link', attrs: { href: '/notice' } }] }],
      },
      {
        type: 'table',
        content: [
          {
            type: 'tableRow',
            content: [
              {
                type: 'tableHeader',
                attrs: { colspan: 2, colwidth: [160, 160] },
                content: [{ type: 'paragraph', content: [{ type: 'text', text: '合并表头' }] }],
              },
            ],
          },
          {
            type: 'tableRow',
            content: [
              { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '第一列' }] }] },
              { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '第二列' }] }] },
            ],
          },
        ],
      },
      { type: 'blockImage', attrs: { src: '/media-board.png', alt: 'JSON 图片', width: '50%', align: 'left' } },
      { type: 'video', attrs: { src: '/media-motion.mp4', width: '50%', align: 'center' } },
      { type: 'audio', attrs: { src: '/media-tone.wav', width: 'compact', align: 'right' } },
    ],
  });
  const savedJSON = ref('');
  const saveJSON = () => {
    if (!jsonEditor.value?.getImageUploadState().canSave) return;
    savedJSON.value = JSON.stringify(jsonEditor.value?.getJSON());
  };
  const reloadJSON = () => {
    tiptapJSON.value = JSON.parse(savedJSON.value);
    jsonEditorKey.value += 1;
  };
  const filePickerConstraint = ref<'all' | 'subset' | 'empty'>('subset');
  const filePickerMultiple = ref(true);
  const filePickerCustomItem = ref(false);
  const filePickerTallItem = ref(false);
  const filePickerCustomPageSize = ref(false);
  const filePickerShowGroups = ref(true);
  const filePickerServerPageSize = ref(0);
  const filePickerRequestSummary = ref('尚未请求');
  const filePickerRequestCount = ref(0);
  const filePickerValue = ref<FileItem | FileItem[] | undefined>([]);
  const coverPickerValue = ref<CoverPickerValue>({ mode: 'single', images: [null] });
  const coverPickerDisabled = ref(false);
  const coverPickerSize = ref<CoverPickerSize>('medium');
  const lastCoverPickerEvent = ref('尚未选择');
  const lastFilePickerEvent = ref('尚未选择');
  const lastFileUploaderEvent = ref('等待上传');
  const filePickerConstraintOptions = [
    { label: '全部类型', value: 'all' },
    { label: '图片 + 文档', value: 'subset' },
    { label: '不允许类型', value: 'empty' },
  ] as const;

  const tableFetcher = computed(() => {
    const scenario = tableState.value;
    return async ({ page, pageSize, keyword }: TableQuery) => {
      tableError.value = false;
      if (scenario === 'loading') {
        return new Promise<{ list: TableRow[]; total: number }>(() => {
          // Keep the request pending so the loading contract remains visible during acceptance.
        });
      }
      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, 360);
      });
      if (scenario === 'error') {
        tableError.value = true;
        throw new Error('Acceptance host: simulated table fetch failure');
      }
      if (scenario === 'empty') return { list: [], total: 0 };

      const normalizedKeyword = keyword?.trim().toLowerCase();
      const filtered = normalizedKeyword
        ? rows.filter((row) =>
            [row.name, row.owner, row.status].some((value) => value.toLowerCase().includes(normalizedKeyword))
          )
        : rows;
      const offset = (page - 1) * pageSize;
      return { list: filtered.slice(offset, offset + pageSize), total: filtered.length };
    };
  });

  const filePickerService = computed<FilePickerAdapter>(() => {
    const adapter = createFakeFilePickerService(filePickerState.value, {
      pageSize: filePickerServerPageSize.value || undefined,
      onList: (params, result) => {
        filePickerRequestCount.value += 1;
        filePickerRequestSummary.value = `第 ${params.page} 页 · 请求 ${params.pageSize} · 实际 ${result.pagination.pageSize} · 返回 ${result.list.length} / ${result.pagination.total} · ${filePickerRequestCount.value} 次响应`;
      },
    });
    if (!filePickerShowGroups.value) delete adapter.listGroups;
    return adapter;
  });
  const fileUploaderService = createFakeFilePickerService('normal');
  const filePickerTypes = computed<readonly FileType[]>(() => {
    if (filePickerConstraint.value === 'empty') return [];
    if (filePickerConstraint.value === 'subset') return ['image', 'document'];
    return ['image', 'video', 'audio', 'document', 'archive', 'other'];
  });
  const statusColor = (status: TableRow['status']) => {
    if (status === 'ready') return 'green';
    if (status === 'blocked') return 'red';
    return 'orange';
  };
  const statusText = (status: TableRow['status']) => {
    if (status === 'ready') return '就绪';
    if (status === 'blocked') return '阻塞';
    return '草稿';
  };
  const recordCoordinateEvent = (selection: CoordinateSelection) => {
    lastCoordinateEvent.value = selection.title
      ? `${selection.title} · ${selection.latitude}, ${selection.longitude}`
      : `${selection.latitude}, ${selection.longitude}`;
  };
  const resetFilter = (model: FilterModel) => Object.assign(model, createFilterModel());
  const recordFilePickerEvent = (value: FileItem | FileItem[] | undefined) => {
    const items = Array.isArray(value) ? value : [value].filter((item): item is FileItem => Boolean(item));
    lastFilePickerEvent.value = items.length ? items.map((item) => item.name).join('、') : '已清空';
  };
  const recordCoverPickerEvent = (value: CoverPickerValue) => {
    const count = value.images.filter(Boolean).length;
    lastCoverPickerEvent.value = `${value.mode} · ${count} 张图片`;
  };
  const recordFileUploaderEvent = (result: FileUploadBatchResult) => {
    lastFileUploaderEvent.value = `成功 ${result.succeeded.length} 项，失败 ${result.failed.length} 项，取消 ${result.cancelled.length} 项`;
  };

  watch([filePickerState, filePickerConstraint], () => {
    lastFilePickerEvent.value = '等待选择';
  });
  watch(filePickerMultiple, (multiple) => {
    filePickerValue.value = multiple ? [] : undefined;
    lastFilePickerEvent.value = '等待选择';
  });
</script>

<template>
  <AuditAcceptance v-if="auditFocused" />
  <div v-else-if="chatFocused" class="acceptance-shell is-component-focused"><ChatAcceptance /></div>
  <div v-else class="acceptance-shell" :class="{ 'is-component-focused': tiptapFocused, 'is-compact-preview': compactPreview }">
    <header v-if="!tiptapFocused" class="topbar">
      <div>
        <div class="product-name">@admin9-labs/admin9-ui</div>
        <h1>独立验收宿主</h1>
      </div>
      <div class="backend-badge"><span aria-hidden="true" />Fake service</div>
    </header>

    <nav v-if="!tiptapFocused" class="section-nav" aria-label="组件验收导航">
      <a href="#chat">AI 聊天</a>
      <a href="#filter-form">AFilterForm</a>
      <a href="#pro-table">AProTable</a>
      <a href="#icon-picker">AIconPicker</a>
      <a href="#coordinate-picker">ACoordinatePicker</a>
      <a href="#tiptap-editor">ATiptapEditor</a>
      <a href="#cover-picker">ACoverPicker</a>
      <a href="#image-picker">AImagePicker</a>
      <a href="#file-picker">AFilePicker</a>
      <a href="#file-uploader">AFileUploader</a>
    </nav>

    <main>
      <ImagePickerAcceptance v-if="!tiptapFocused" />
      <ChatAcceptance v-if="!tiptapFocused" />
      <section v-if="!tiptapFocused" id="filter-form" class="acceptance-section" data-testid="filter-form-section">
        <div class="section-heading">
          <div>
            <span class="section-index">01</span>
            <h2>AFilterForm</h2>
          </div>
        </div>

        <div class="filter-form-gallery">
          <article class="filter-form-scenario" data-testid="weighted-filter-form">
            <h3>标题与类型 · 2:1</h3>
            <AFilterForm
              :model="weightedFilter"
              :cols="{ xs: 1, sm: 1, md: 2 }"
              :field-flex="{ title: 2, type: 1 }"
              @search="lastWeightedSearch = JSON.stringify($event)"
              @reset="resetFilter(weightedFilter)"
            >
              <a-form-item field="title" label="标题">
                <a-input v-model="weightedFilter.title" placeholder="请输入标题" allow-clear />
              </a-form-item>
              <a-form-item field="type" label="内容类型">
                <a-select v-model="weightedFilter.type" placeholder="全部" allow-clear>
                  <a-option value="article">文章</a-option>
                  <a-option value="video">视频</a-option>
                </a-select>
              </a-form-item>
            </AFilterForm>
            <p data-testid="weighted-filter-result">查询结果：{{ lastWeightedSearch }}</p>
          </article>

          <article class="filter-form-scenario" data-testid="ratio-filter-form">
            <h3>三个字段 · 3:4:5</h3>
            <AFilterForm
              :model="ratioFilter"
              :field-flex="{ workOrderNo: 3, title: 4, type: 5 }"
              @reset="resetFilter(ratioFilter)"
            >
              <a-form-item field="workOrderNo" label="客户工单编号">
                <a-input v-model="ratioFilter.workOrderNo" allow-clear />
              </a-form-item>
              <a-form-item field="title" label="标题">
                <a-input v-model="ratioFilter.title" allow-clear />
              </a-form-item>
              <a-form-item field="type" label="内容类型">
                <a-select v-model="ratioFilter.type" placeholder="全部" allow-clear />
              </a-form-item>
            </AFilterForm>
          </article>

          <article class="filter-form-scenario" data-testid="partial-filter-form">
            <h3>不满一行 · 保留空位</h3>
            <AFilterForm :model="partialFilter" :field-flex="{ title: 2 }" @reset="resetFilter(partialFilter)">
              <a-form-item field="title" label="标题">
                <a-input v-model="partialFilter.title" allow-clear />
              </a-form-item>
              <a-form-item field="type" label="内容类型">
                <a-select v-model="partialFilter.type" placeholder="全部" allow-clear />
              </a-form-item>
            </AFilterForm>
          </article>

          <article class="filter-form-scenario" data-testid="single-filter-form">
            <h3>单行筛选</h3>
            <AFilterForm :model="singleFilter" @reset="resetFilter(singleFilter)">
              <a-form-item field="workOrderNo" label="工单编号">
                <a-input v-model="singleFilter.workOrderNo" placeholder="请输入工单编号" allow-clear />
              </a-form-item>
              <a-form-item field="title" label="工单标题">
                <a-input v-model="singleFilter.title" placeholder="请输入工单标题" allow-clear />
              </a-form-item>
              <a-form-item field="type" label="工单类型">
                <a-select v-model="singleFilter.type" placeholder="全部" allow-clear>
                  <a-option value="consultation">咨询</a-option>
                  <a-option value="fault">故障</a-option>
                </a-select>
              </a-form-item>
            </AFilterForm>
          </article>

          <article class="filter-form-scenario" data-testid="multiple-filter-form">
            <h3>多行筛选</h3>
            <AFilterForm :model="multipleFilter" @reset="resetFilter(multipleFilter)">
              <a-form-item field="workOrderNo" label="工单编号">
                <a-input v-model="multipleFilter.workOrderNo" placeholder="请输入工单编号" allow-clear />
              </a-form-item>
              <a-form-item field="title" label="工单标题">
                <a-input v-model="multipleFilter.title" placeholder="请输入工单标题" allow-clear />
              </a-form-item>
              <a-form-item field="type" label="工单类型">
                <a-select v-model="multipleFilter.type" placeholder="全部" allow-clear />
              </a-form-item>
              <a-form-item field="priority" label="优先级">
                <a-select v-model="multipleFilter.priority" placeholder="全部" allow-clear />
              </a-form-item>
              <a-form-item field="createdAt" label="创建时间">
                <a-range-picker v-model="multipleFilter.createdAt" value-format="YYYY-MM-DD" />
              </a-form-item>
              <a-form-item field="status" label="状态">
                <a-select v-model="multipleFilter.status" placeholder="全部" allow-clear />
              </a-form-item>
            </AFilterForm>
          </article>

          <article class="filter-form-scenario" data-testid="collapsible-filter-form">
            <h3>可折叠筛选</h3>
            <AFilterForm
              :model="collapsibleFilter"
              :field-flex="{ title: 2, createdAt: 2, keyword: 2 }"
              @reset="resetFilter(collapsibleFilter)"
            >
              <a-form-item field="workOrderNo" label="工单编号">
                <a-input v-model="collapsibleFilter.workOrderNo" placeholder="请输入工单编号" allow-clear />
              </a-form-item>
              <a-form-item field="title" label="工单标题">
                <a-input v-model="collapsibleFilter.title" placeholder="请输入工单标题" allow-clear />
              </a-form-item>
              <a-form-item field="type" label="工单类型">
                <a-select v-model="collapsibleFilter.type" placeholder="全部" allow-clear />
              </a-form-item>
              <a-form-item field="priority" label="优先级">
                <a-select v-model="collapsibleFilter.priority" placeholder="全部" allow-clear />
              </a-form-item>
              <a-form-item field="createdAt" label="创建时间">
                <a-range-picker v-model="collapsibleFilter.createdAt" value-format="YYYY-MM-DD" />
              </a-form-item>
              <a-form-item field="status" label="状态">
                <a-select v-model="collapsibleFilter.status" placeholder="全部" allow-clear />
              </a-form-item>
              <a-form-item field="assignee" label="处理人">
                <a-select v-model="collapsibleFilter.assignee" placeholder="全部" allow-clear />
              </a-form-item>
              <a-form-item field="customer" label="客户">
                <a-select v-model="collapsibleFilter.customer" placeholder="全部" allow-clear />
              </a-form-item>
              <a-form-item field="keyword" label="关键词">
                <a-input v-model="collapsibleFilter.keyword" placeholder="请输入问题描述关键词" allow-clear />
              </a-form-item>
            </AFilterForm>
          </article>
        </div>
      </section>

      <section v-if="!tiptapFocused" id="pro-table" class="acceptance-section" data-testid="pro-table-section">
        <div class="section-heading">
          <div>
            <span class="section-index">02</span>
            <h2>AProTable</h2>
          </div>
          <a-radio-group v-model="tableState" type="button" size="small" data-testid="table-state-control">
            <a-radio v-for="option in stateOptions" :key="option.value" :value="option.value">
              {{ option.label }}
            </a-radio>
          </a-radio-group>
        </div>

        <a-alert v-if="tableError" type="error" data-testid="table-error-state">模拟 fetcher 已拒绝请求</a-alert>
        <AProTable
          :key="tableState"
          v-model:selected-keys="selectedKeys"
          :columns="columns"
          :fetcher="tableFetcher"
          :actions="tableActions"
          :permission="tablePermission"
          :page-size="4"
          :pagination-options="{ pageSizeOptions: [4, 10, 20] }"
          :selection-options="{ showCheckedAll: true, onlyCurrent: true }"
          :scroll="{ x: 760 }"
          title="发布检查"
          searchable
          surface
          multiple
          @loading-change="tableLoading = $event"
          @data-change="recordTableData"
        >
          <template #surface-title>组件发布检查</template>
          <template #toolbar-left>
            <a-button type="primary" data-testid="pro-table-create">
              <template #icon><icon-plus /></template>
              新增
            </a-button>
            <a-button data-testid="pro-table-import">
              <template #icon><icon-upload /></template>
              导入
            </a-button>
          </template>
          <template #toolbar-right>
            <a-tooltip content="导出">
              <a-button shape="circle" aria-label="导出" data-testid="pro-table-export">
                <template #icon><icon-download /></template>
              </a-button>
            </a-tooltip>
          </template>
          <template #before-table>
            <a-alert type="info" data-testid="pro-table-before-table">{{ tableDataSummary }}</a-alert>
          </template>
          <template #status="{ record }">
            <a-tag :color="statusColor(record.status)">{{ statusText(record.status) }}</a-tag>
          </template>
          <template #footer="{ total }"> 当前查询共 {{ total }} 条 · {{ tableLoading ? '加载中' : '加载完成' }} </template>
        </AProTable>
      </section>

      <section v-if="!tiptapFocused" id="icon-picker" class="acceptance-section" data-testid="icon-picker-section">
        <div class="section-heading">
          <div>
            <span class="section-index">03</span>
            <h2>AIconPicker</h2>
          </div>
          <div class="section-controls">
            <a-radio-group v-model="iconMode" type="button" size="small" data-testid="icon-mode-control">
              <a-radio value="normal">正常</a-radio>
              <a-radio value="readonly">只读</a-radio>
              <a-radio value="disabled">禁用</a-radio>
            </a-radio-group>
            <a-tag color="arcoblue">{{ iconValue || '未选择' }}</a-tag>
          </div>
        </div>

        <div class="icon-workspace component-frame">
          <label for="icon-picker-field">图标字段</label>
          <AIconPicker
            id="icon-picker-field"
            v-model="iconValue"
            allow-clear
            :readonly="iconMode === 'readonly'"
            :disabled="iconMode === 'disabled'"
            placeholder="选择一个 Arco 图标"
            data-testid="icon-picker"
          />
          <span class="scenario-note">官方分类 · 跨分类搜索 · 搜索清空恢复分类 · 空结果</span>
        </div>
      </section>

      <section v-if="!tiptapFocused" id="coordinate-picker" class="acceptance-section" data-testid="coordinate-picker-section">
        <div class="section-heading">
          <div>
            <span class="section-index">04</span>
            <h2>ACoordinatePicker</h2>
          </div>
          <div class="section-controls">
            <a-radio-group v-model="coordinateMode" type="button" size="small" data-testid="coordinate-mode-control">
              <a-radio value="normal">正常</a-radio>
              <a-radio value="readonly">只读</a-radio>
              <a-radio value="disabled">禁用</a-radio>
            </a-radio-group>
          </div>
        </div>

        <div class="coordinate-workspace component-frame">
          <div>
            <div class="field-label">门店坐标</div>
            <ACoordinatePicker
              v-model="coordinateValue"
              :api-key="tencentMapApiKey"
              :center="coordinateValue"
              :readonly="coordinateMode === 'readonly'"
              :disabled="coordinateMode === 'disabled'"
              allow-clear
              data-testid="coordinate-picker"
              @confirm="recordCoordinateEvent"
            />
          </div>
          <dl class="event-readout" aria-live="polite">
            <dt>当前坐标</dt>
            <dd>{{ coordinateValue ? `${coordinateValue.latitude}, ${coordinateValue.longitude}` : '未选择' }}</dd>
            <dt>最近确认</dt>
            <dd>{{ lastCoordinateEvent }}</dd>
          </dl>
        </div>
      </section>

      <section
        id="tiptap-editor"
        class="acceptance-section"
        :class="{ 'is-focused-acceptance': tiptapFocused }"
        data-testid="tiptap-editor-section"
      >
        <div class="section-heading">
          <div>
            <span class="section-index">05</span>
            <h2>ATiptapEditor</h2>
          </div>
          <a-radio-group v-model="editorMode" type="button" size="small" data-testid="editor-mode-control">
            <a-radio value="normal">正常</a-radio>
            <a-radio value="readonly">只读</a-radio>
            <a-radio value="disabled">禁用</a-radio>
          </a-radio-group>
        </div>

        <div class="tiptap-workspace component-frame">
          <a-radio-group
            v-model="editorScenario"
            type="button"
            size="small"
            aria-label="编辑器演示场景"
            data-testid="editor-scenario-control"
          >
            <a-radio value="article">文章示例</a-radio>
            <a-radio value="acceptance">验收场景</a-radio>
          </a-radio-group>
          <details class="tiptap-manuscript">
            <summary>来稿整理体验</summary>
            <p>复制来稿 → 粘贴到正文 → 整理标题与文字 → 配图裁剪 → 切换只读通读。下面的辅助操作仅用于演示。</p>
            <a-space wrap>
              <a-button @click="copyManuscript('normal')">复制来稿</a-button>
              <a-button @click="copyManuscript('overLimit')">复制超长段落</a-button>
              <a-button @click="copyManuscript('missingImage')">复制含本地图片的来稿</a-button>
              <a-button :disabled="editorMode !== 'normal'" @click="htmlEditor?.clear()">从空白稿开始</a-button>
            </a-space>
            <p role="status">{{ manuscriptCopyStatus }}</p>
            <!-- This fixture is a local, static article, never user-provided HTML. -->
            <!-- eslint-disable-next-line vue/no-v-html -->
            <div class="tiptap-manuscript__source" v-html="previewManuscript" />
          </details>
          <a-space v-if="compactPreview" wrap>
            <label>
              {{ externalToolbar ? '工具栏区域' : '编辑器容器' }}宽度上限 {{ editorWidth }}px
              <input v-model.number="editorWidth" type="range" min="320" max="1280" data-testid="tiptap-container-width" />
            </label>
            <label><input v-model="externalToolbar" type="checkbox" data-testid="tiptap-external-toggle" /> 外置工具栏</label>
            <label><input v-model="toolbarSplit" type="checkbox" data-testid="tiptap-split-toggle" /> 组间竖线</label>
            <label><input v-model="showEditorExtra" type="checkbox" data-testid="tiptap-extra-toggle" /> 显示导入 Word</label>
          </a-space>
          <div
            v-if="externalToolbar && editorMode !== 'readonly'"
            class="tiptap-external-bar"
            :style="{ width: `min(100%, ${editorWidth}px)` }"
          >
            <div ref="toolbarHost" class="tiptap-toolbar-host" />
            <TiptapImportExample v-if="showEditorExtra" :disabled="editorMode === 'disabled'" />
          </div>
          <div
            data-testid="tiptap-container"
            :style="compactPreview ? { width: `min(100%, ${externalToolbar ? 880 : editorWidth}px)` } : undefined"
          >
            <ATiptapEditor
              :key="editorScenario"
              ref="htmlEditor"
              v-model="tiptapValue"
              :toolbar-target="toolbarHost"
              :toolbar-split="toolbarSplit"
              :toolbar-layout="compactPreview ? 'compact' : undefined"
              :show-audio="showAllEditorTools"
              :show-attachment="showAllEditorTools"
              :service="filePickerService"
              :image-crop="editorImageCrop"
              :readonly="editorMode === 'readonly'"
              :disabled="editorMode === 'disabled'"
              max-height="min(640px, 60dvh)"
              :max-length="2000"
              :can-upload-image="true"
              :can-create-group="filePickerShowGroups"
              can-delete-files
              :can-move-files="filePickerShowGroups"
              :can-upload-video="true"
              :can-upload-audio="true"
              placeholder="请输入正文"
              data-testid="tiptap-editor"
              @image-upload-state-change="htmlUploadState = $event"
            >
              <template v-if="compactPreview && !externalToolbar && showEditorExtra" #toolbar-extra="{ disabled, readonly }">
                <TiptapImportExample :disabled="disabled || readonly" />
              </template>
            </ATiptapEditor>
          </div>
          <a-space wrap>
            <a-button v-if="editorScenario === 'acceptance'" data-testid="tiptap-after-editor-focus-target"
              >编辑器后的操作</a-button
            >
            <a-button :disabled="editorMode !== 'normal' || !htmlUploadState.canSave" @click="saveHTML">模拟保存</a-button>
            <span role="status">
              <template v-if="htmlUploadState.cropCommitPending">正在应用裁剪，请稍候。</template>
              <template v-else-if="htmlUploadState.failed">有图片上传失败，请重试或删除失败图片后保存。</template>
              <template v-else-if="!htmlUploadState.canSave">图片上传中，请稍候。</template>
              <template v-else-if="savedHTML !== null">已模拟保存到当前页面，刷新后不保留。</template>
              <template v-else>仅演示保存效果，刷新后不保留。</template>
            </span>
          </a-space>
          <template v-if="editorScenario === 'acceptance'">
            <h3>JSON 模型</h3>
            <ATiptapEditor
              :key="jsonEditorKey"
              ref="jsonEditor"
              v-model="tiptapJSON"
              value-format="json"
              :can-upload-image="true"
              :service="filePickerService"
              :image-crop="editorImageCrop"
              :readonly="editorMode === 'readonly'"
              :disabled="editorMode === 'disabled'"
              :max-length="2000"
              data-testid="tiptap-json-editor"
              @image-upload-state-change="jsonUploadState = $event"
            />
            <a-space wrap>
              <a-button
                data-testid="save-json"
                :disabled="editorMode !== 'normal' || !jsonUploadState.canSave"
                @click="saveJSON"
                >模拟保存 JSON</a-button
              >
              <a-button data-testid="reload-json" :disabled="!savedJSON" @click="reloadJSON">回填已保存内容</a-button>
              <a-button data-testid="clear-json" :disabled="editorMode !== 'normal'" @click="jsonEditor?.clear()"
                >清空 JSON 内容</a-button
              >
            </a-space>
            <span v-if="jsonUploadState.cropCommitPending" role="status">正在应用裁剪，请稍候。</span>
            <span v-else-if="jsonUploadState.failed" role="status">有图片上传失败，请重试或删除失败图片后保存。</span>
            <span v-else-if="!jsonUploadState.canSave" role="status">图片上传中，请稍候。</span>
          </template>
          <details>
            <summary>开发调试</summary>
            <div class="tiptap-readout">
              <span>HTML 输出</span>
              <code>{{ tiptapValue || '（空）' }}</code>
            </div>
            <div v-if="editorScenario === 'acceptance'" class="tiptap-readout">
              <span>JSON 输出</span>
              <code data-testid="tiptap-json-output">{{ JSON.stringify(tiptapJSON, null, 2) }}</code>
            </div>
          </details>
        </div>
      </section>

      <section v-if="!tiptapFocused" id="file-uploader" class="acceptance-section" data-testid="file-uploader-section">
        <div class="section-heading">
          <div>
            <span class="section-index">06</span>
            <h2>AFileUploader</h2>
          </div>
        </div>

        <div class="component-frame">
          <div class="field-label">设计稿图片上传</div>
          <AFileUploader
            :service="fileUploaderService"
            :file-types="['image']"
            group-id="campaign"
            :limit="5"
            :max-file-size="5242880"
            data-testid="standalone-file-uploader"
            @complete="recordFileUploaderEvent"
          />
          <div class="scenario-note" aria-live="polite">{{ lastFileUploaderEvent }}</div>
        </div>
      </section>

      <section v-if="!tiptapFocused" id="file-picker" class="acceptance-section" data-testid="file-picker-section">
        <div class="section-heading">
          <div>
            <span class="section-index">07</span>
            <h2>AFilePicker</h2>
          </div>
          <div class="section-controls">
            <a-radio-group v-model="filePickerMultiple" type="button" size="small" data-testid="file-picker-mode-control">
              <a-radio :value="true">多选</a-radio>
              <a-radio :value="false">单选</a-radio>
            </a-radio-group>
            <label><input v-model="filePickerCustomItem" type="checkbox" /> 自定义文件卡片</label>
            <label><input v-model="filePickerTallItem" type="checkbox" /> 超高自定义内容</label>
            <label><input v-model="filePickerCustomPageSize" type="checkbox" /> 每页 10 项（默认 20）</label>
            <label><input v-model="filePickerShowGroups" type="checkbox" /> 显示分组</label>
            <label
              >服务实际每页
              <select v-model="filePickerServerPageSize" aria-label="File server page size">
                <option :value="0">按请求数量</option>
                <option :value="10">10</option>
                <option :value="24">24</option>
              </select></label
            >
            <a-radio-group
              v-model="filePickerConstraint"
              type="button"
              size="small"
              data-testid="file-picker-constraint-control"
            >
              <a-radio v-for="option in filePickerConstraintOptions" :key="option.value" :value="option.value">
                {{ option.label }}
              </a-radio>
            </a-radio-group>
            <a-radio-group v-model="filePickerState" type="button" size="small" data-testid="file-picker-state-control">
              <a-radio v-for="option in stateOptions" :key="option.value" :value="option.value">
                {{ option.label }}
              </a-radio>
            </a-radio-group>
          </div>
        </div>

        <div class="file-picker-workspace component-frame">
          <div>
            <div class="field-label">附件字段</div>
            <AFilePicker
              v-model="filePickerValue"
              :service="filePickerService"
              :file-types="filePickerTypes"
              default-view="list"
              :page-size="filePickerCustomPageSize ? 10 : undefined"
              :limit="4"
              :multiple="filePickerMultiple"
              can-upload
              :can-create-group="filePickerShowGroups"
              can-delete-files
              :can-move-files="filePickerShowGroups"
              data-testid="file-picker"
              @change="recordFilePickerEvent"
              @selection-change="recordFilePickerEvent"
            >
              <template v-if="filePickerCustomItem || filePickerTallItem" #item="{ item }">
                <span
                  :style="{ minHeight: filePickerTallItem ? '420px' : undefined }"
                  style="display: block; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis"
                  >{{ item.name }}</span
                >
              </template>
            </AFilePicker>
          </div>
          <dl class="event-readout" aria-live="polite">
            <dt>选择模式</dt>
            <dd>{{ filePickerMultiple ? '多选' : '单选' }}</dd>
            <dt>类型约束</dt>
            <dd>{{ filePickerConstraintOptions.find((option) => option.value === filePickerConstraint)?.label }}</dd>
            <dt>当前场景</dt>
            <dd>{{ stateOptions.find((option) => option.value === filePickerState)?.label }}</dd>
            <dt>最近事件</dt>
            <dd>{{ lastFilePickerEvent }}</dd>
            <dt>分页请求</dt>
            <dd data-testid="file-picker-request-summary">{{ filePickerRequestSummary }}</dd>
          </dl>
        </div>
      </section>

      <section v-if="!tiptapFocused" id="cover-picker" class="acceptance-section" data-testid="cover-picker-section">
        <div class="section-heading">
          <div>
            <span class="section-index">08</span>
            <h2>ACoverPicker</h2>
          </div>
          <div class="section-controls">
            <a-radio-group v-model="coverPickerSize" type="button" size="small" data-testid="cover-picker-size-control">
              <a-radio value="small">小</a-radio>
              <a-radio value="medium">中</a-radio>
              <a-radio value="large">大</a-radio>
            </a-radio-group>
            <a-switch v-model="coverPickerDisabled" data-testid="cover-picker-disabled-control">
              <template #checked>禁用</template>
              <template #unchecked>可编辑</template>
            </a-switch>
          </div>
        </div>

        <div class="cover-picker-workspace component-frame">
          <div>
            <div class="field-label">展示封面</div>
            <ACoverPicker
              v-model="coverPickerValue"
              :size="coverPickerSize"
              :service="filePickerService"
              :disabled="coverPickerDisabled"
              can-upload
              :can-create-group="filePickerShowGroups"
              can-delete-files
              :can-move-files="filePickerShowGroups"
              data-testid="cover-picker"
              @change="recordCoverPickerEvent"
            />
          </div>
          <dl class="event-readout" aria-live="polite">
            <dt>当前模式</dt>
            <dd>{{ coverPickerValue.mode }}</dd>
            <dt>位置状态</dt>
            <dd>{{ coverPickerValue.images.map((item) => item?.name || '空').join(' / ') || '无封面' }}</dd>
            <dt>最近事件</dt>
            <dd>{{ lastCoverPickerEvent }}</dd>
          </dl>
        </div>
      </section>
    </main>
  </div>
</template>
