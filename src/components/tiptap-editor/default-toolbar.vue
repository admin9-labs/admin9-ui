<script setup lang="ts">
  import { useI18n } from 'vue-i18n';
  import ToolbarGroup from './toolbar-group.vue';

  defineProps<{ toolbarWide: boolean; toolbarNarrow: boolean; interactionDisabled: boolean; toolbarMenu: string }>();
  const emit = defineEmits<{ (event: 'menu', name: string, visible: boolean): void }>();
  const { t } = useI18n();
</script>

<template>
  <div class="a9-tiptap-editor__toolbar-blocks a9-tiptap-editor__tool-group">
    <slot name="block" />
    <slot name="fontSize" />
  </div>
  <div class="a9-tiptap-editor__toolbar-basic a9-tiptap-editor__tool-group">
    <slot name="bold" />
    <slot name="italic" />
    <slot name="underline" />
    <slot v-if="toolbarWide" name="strike" />
    <slot name="textColor" />
  </div>
  <div class="a9-tiptap-editor__toolbar-text a9-tiptap-editor__tool-group">
    <ToolbarGroup
      :collapsed="!toolbarWide"
      :visible="toolbarMenu === 'text'"
      :label="t('admin9Ui.tiptapEditor.textMenu')"
      :disabled="interactionDisabled"
      @update:visible="emit('menu', 'text', $event)"
    >
      <slot v-if="!toolbarWide" name="strike" />
      <slot name="formatPainter" />

      <slot name="clearFormat" />
    </ToolbarGroup>
  </div>
  <div class="a9-tiptap-editor__toolbar-paragraph a9-tiptap-editor__tool-group">
    <ToolbarGroup
      :collapsed="toolbarNarrow"
      :visible="toolbarMenu === 'paragraph'"
      :label="t('admin9Ui.tiptapEditor.paragraphMenu')"
      :disabled="interactionDisabled"
      @update:visible="emit('menu', 'paragraph', $event)"
    >
      <slot name="alignment" />
      <slot name="bulletList" />
      <slot name="orderedList" />
      <slot name="blockquote" />

      <slot name="spacing" />
    </ToolbarGroup>
  </div>
  <div class="a9-tiptap-editor__toolbar-insert a9-tiptap-editor__tool-group">
    <slot name="link" />

    <slot name="image" />

    <slot name="table" />

    <slot name="insertMenu" />
  </div>
  <div v-if="$slots.extra" class="a9-tiptap-editor__toolbar-extra"><slot name="extra" /></div>
  <div
    class="a9-tiptap-editor__toolbar-history a9-tiptap-editor__tool-group"
    role="group"
    :aria-label="t('admin9Ui.tiptapEditor.historyTools')"
  >
    <slot name="undo" />
    <slot name="redo" />
  </div>
</template>

<style scoped lang="less">
  .a9-tiptap-editor__toolbar-blocks {
    grid-area: blocks;
  }

  .a9-tiptap-editor__toolbar-basic {
    grid-area: basic;
  }

  .a9-tiptap-editor__toolbar-text {
    grid-area: text;
  }

  .a9-tiptap-editor__toolbar-paragraph {
    grid-area: paragraph;
  }

  .a9-tiptap-editor__toolbar-insert {
    grid-area: insert;
  }

  .a9-tiptap-editor__toolbar-history {
    grid-area: history;
    justify-self: end;
  }

  .a9-tiptap-editor__toolbar-extra {
    grid-column: 1 / -1;
    min-width: 0;
  }

  .a9-tiptap-editor__toolbar-extra:empty {
    display: none;
  }

  .is-wide > .a9-tiptap-editor__toolbar-extra {
    grid-area: extra;
  }

  .a9-tiptap-editor__tool-group {
    display: flex;
    gap: 2px;
    align-items: center;
    min-width: 0;
  }
</style>
