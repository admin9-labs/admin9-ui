<script setup lang="ts">
  import { ref } from 'vue';

  defineProps<{ disabled: boolean }>();
  const open = ref(false);
</script>

<template>
  <div class="tiptap-import-example">
    <a-tooltip content="导入 Word">
      <a-button
        size="small"
        type="text"
        :disabled="disabled"
        aria-label="导入 Word"
        data-testid="tiptap-import-button"
        @click="open = true"
      >
        <template #icon><icon-import /></template>
      </a-button>
    </a-tooltip>
    <a-modal v-model:visible="open" title="导入 Word" :footer="false">
      <a-button data-testid="tiptap-import-close" @click="open = false">关闭模拟导入</a-button>
    </a-modal>
  </div>
</template>

<style scoped>
  .tiptap-import-example {
    display: inline-flex;
    align-items: center;
  }
</style>
