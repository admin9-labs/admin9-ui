<script setup lang="ts">
  import { ref } from 'vue';

  defineProps<{ groups: string[][] }>();
  const row = ref<HTMLElement>();
  const focusTool = (key: string) => {
    row.value?.querySelector<HTMLButtonElement>(`[data-compact-tool="${key}"] button`)?.focus({ preventScroll: true });
  };
  defineExpose({ focusTool });
</script>

<template>
  <div ref="row" class="a9-compact-toolbar__row">
    <div
      v-for="group in groups"
      :key="group[0]"
      class="a9-compact-toolbar__group"
      :class="{ 'is-extra': group[0] === 'extra' }"
    >
      <span v-for="key in group" :key="key" :data-compact-tool="key" class="a9-compact-toolbar__control">
        <slot :name="key" />
      </span>
    </div>
  </div>
</template>

<style scoped lang="less">
  .a9-compact-toolbar__row {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    align-items: center;
    padding: 2px;
    overflow-x: clip;
  }

  .a9-compact-toolbar__group {
    position: relative;
    display: inline-flex;
    flex-wrap: wrap;
    gap: 2px;
    align-items: center;
    max-width: 100%;
  }

  .a9-compact-toolbar__group.is-extra {
    margin-inline-start: auto;
  }

  .a9-compact-toolbar__group + :not(.is-extra)::before {
    position: absolute;
    inset-inline-start: -7px;
    width: 1px;
    height: 14px;
    background: var(--a9-toolbar-split-color, var(--color-border-2));
    content: '';
  }

  .a9-compact-toolbar__control {
    display: inline-flex;
    align-items: center;
    max-width: 100%;

    :deep(.arco-btn-size-small:not(.arco-btn-only-icon)) {
      padding-inline: 5px;
    }

    :deep(.a9-compact-toolbar__label) {
      display: inline-grid;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;

      > span {
        grid-area: 1 / 1;
      }

      > [data-label]::before {
        visibility: hidden;
        content: attr(data-label);
      }
    }

    :deep(.a9-media-menu__arrow),
    :deep(.a9-text-format-arrow) {
      margin-inline-start: 2px;
    }

    :deep(.arco-icon:not(.a9-media-menu__arrow, .a9-text-format-arrow)) {
      font-size: 16px;
    }
  }

  .a9-compact-toolbar__control:empty,
  .a9-compact-toolbar__group:not(:has(.a9-compact-toolbar__control > *)) {
    display: none;
  }
</style>
