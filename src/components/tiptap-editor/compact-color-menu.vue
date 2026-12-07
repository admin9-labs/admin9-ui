<script setup lang="ts">
  import { computed, nextTick, ref, watch } from 'vue';
  import { ColorPicker } from '@arco-design/web-vue';
  import { useI18n } from 'vue-i18n';
  import { compactPanelPopup } from './compact-popup';
  import ToolbarTooltip from './toolbar-tooltip.vue';

  const props = defineProps<{
    kind: 'color' | 'highlight';
    label: string;
    visible: boolean;
    disabled: boolean;
    hint?: string;
  }>();
  const emit = defineEmits<{
    (event: 'visible', value: boolean): void;
    (event: 'apply', color: string | null): void;
  }>();
  const { t } = useI18n();
  const text = (key: string) => t(`admin9Ui.tiptapEditor.${key}`);
  const basic = [
    '#ffffff',
    '#ffd7d5',
    '#ffdaa9',
    '#fffed5',
    '#d4fa00',
    '#73fcd6',
    '#a5c8ff',
    '#ffacd5',
    '#ff7faa',
    '#d6d6d6',
    '#ffacaa',
    '#ffb995',
    '#fffb00',
    '#73fa79',
    '#00fcff',
    '#78acfe',
    '#d84fa9',
    '#ff4f79',
    '#b2b2b2',
    '#d7aba9',
    '#ff6827',
    '#ffda51',
    '#00d100',
    '#00d5ff',
    '#0080ff',
    '#ac39ff',
    '#ff2941',
    '#888888',
    '#7a4442',
    '#ff4c00',
    '#ffa900',
    '#3da742',
    '#3daad6',
    '#0052ff',
    '#7a4fd6',
    '#d92142',
    '#000000',
    '#7b0c00',
    '#ff4c41',
    '#d6a841',
    '#407600',
    '#007aaa',
    '#021eaa',
    '#797baa',
    '#ab1942',
  ];
  const recent = ref<string[]>([]);
  const last = ref<string | null>(null);
  const hex = ref('');
  const more = ref(false);
  const trigger = ref<{ $el: HTMLButtonElement }>();
  const panel = ref<HTMLElement>();
  const valid = computed(() => /^#?(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(hex.value.trim()));
  const expandHex = (value: string) => {
    const digits = value.trim().replace(/^#/, '').toLowerCase();
    const full = digits.length === 3 ? digits.replace(/./g, '$&$&') : digits;
    return `#${full}`;
  };
  const choose = (value: string | null) => {
    if (props.disabled) return;
    last.value = value && expandHex(value);
    if (last.value) recent.value = [last.value, ...recent.value.filter((item) => item !== last.value)].slice(0, 8);
    emit('apply', last.value);
  };
  const cancel = () => {
    emit('visible', false);
    trigger.value?.$el.focus({ preventScroll: true });
  };
  watch(
    () => props.visible,
    async (visible) => {
      if (!visible) return;
      more.value = false;
      hex.value = (last.value ?? '#ff0000').slice(1);
      await nextTick();
      panel.value?.focus({ preventScroll: true });
    }
  );
</script>

<template>
  <a-popover
    trigger="click"
    v-bind="compactPanelPopup"
    :popup-visible="visible"
    :disabled="disabled"
    @popup-visible-change="emit('visible', $event)"
  >
    <ToolbarTooltip :content="text(kind === 'color' ? 'fontColorTool' : 'backgroundColorTool')" :suppressed="visible">
      <a-button
        ref="trigger"
        class="a9-color-trigger"
        type="text"
        size="small"
        :disabled="disabled"
        :aria-label="label"
        :aria-expanded="visible"
        aria-haspopup="dialog"
        @mousedown.prevent
        @keydown.down.prevent="emit('visible', true)"
        @keydown.esc.stop.prevent="cancel"
      >
        <template #icon>
          <span class="a9-color-symbol" aria-hidden="true">
            <span v-if="kind === 'color'" class="a9-color-letter">A</span>
            <span v-else class="a9-color-background">ab</span>
            <span v-if="last" class="a9-color-indicator" :style="{ backgroundColor: last }" />
          </span>
          <span class="a9-color-caret" aria-hidden="true" />
        </template>
      </a-button>
    </ToolbarTooltip>
    <template #content>
      <div
        ref="panel"
        class="a9-color-panel"
        tabindex="-1"
        role="dialog"
        :aria-label="label"
        @keydown.esc.stop.prevent="cancel"
      >
        <p v-if="hint">{{ hint }}</p>
        <p>{{ text('recentColors') }}</p>
        <div class="a9-color-grid">
          <button
            type="button"
            class="a9-color-clear"
            :aria-label="text(kind === 'color' ? 'restoreTextColor' : 'removeHighlight')"
            :title="text(kind === 'color' ? 'restoreTextColor' : 'removeHighlight')"
            @click="choose(null)"
          />
          <button
            v-for="color in recent"
            :key="color"
            type="button"
            :aria-label="color"
            :title="color"
            :style="{ backgroundColor: color }"
            @click="choose(color)"
          />
        </div>
        <div class="a9-color-tabs">
          <button type="button" :aria-pressed="!more" @click="more = false">{{ text('basicColors') }}</button>
          <button type="button" :aria-pressed="more" @click="more = true">{{ text('moreColors') }}</button>
        </div>
        <div v-if="!more" class="a9-color-grid">
          <button
            v-for="color in basic"
            :key="color"
            type="button"
            :aria-label="color"
            :title="color"
            :style="{ backgroundColor: color }"
            @click="choose(color)"
          />
        </div>
        <ColorPicker
          v-else
          class="a9-color-spectrum"
          hide-trigger
          disabled-alpha
          format="hex"
          :model-value="valid ? expandHex(hex) : '#ff0000'"
          @update:model-value="hex = $event.replace(/^#/, '')"
        />
        <form @submit.prevent="valid && choose(hex)">
          <span class="a9-color-preview" :style="{ backgroundColor: valid ? expandHex(hex) : undefined }" />
          <label class="a9-color-hex"
            >#<input
              v-model="hex"
              aria-label="HEX"
              :aria-invalid="!valid"
              :aria-description="valid ? undefined : text('invalidHexColor')"
              spellcheck="false"
              autocomplete="off"
          /></label>
          <a-button size="small" html-type="submit" :disabled="!valid">{{ text('confirmColor') }}</a-button>
        </form>
        <p v-if="!valid" class="a9-color-error" role="status">{{ text('invalidHexColor') }}</p>
      </div>
    </template>
  </a-popover>
</template>

<style scoped lang="less">
  .a9-color-trigger.arco-btn {
    width: auto;
    padding-inline: 4px;
  }

  .a9-color-trigger :deep(.arco-btn-icon) {
    display: inline-flex;
    gap: 4px;
    align-items: center;
  }

  .a9-color-symbol {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 16px;
    height: 24px;
  }

  .a9-color-letter {
    font: 17px/1 Arial, sans-serif;
  }

  .a9-color-background {
    padding: 0 2px;
    color: var(--color-bg-2);
    font: 12px/15px Arial, sans-serif;
    background: var(--color-text-2);
    border-radius: 1px;
  }

  .a9-color-indicator {
    position: absolute;
    bottom: 2px;
    left: 50%;
    width: 15px;
    height: 3px;
    transform: translateX(-50%);
  }

  .a9-color-caret {
    border-inline: 3px solid transparent;
    border-top: 4px solid currentcolor;
  }

  .a9-color-panel {
    width: 216px;
    max-width: calc(100vw - 48px);
    max-height: min(360px, 65dvh);
    overflow: auto;
    color: var(--color-text-2);
    outline: none;
  }

  .a9-color-panel p {
    margin: 0 0 6px;
  }

  .a9-color-grid {
    display: grid;
    grid-template-columns: repeat(9, minmax(0, 1fr));
    gap: 4px;
  }

  .a9-color-grid button,
  .a9-color-preview {
    aspect-ratio: 1;
    padding: 0;
    border: 1px solid var(--color-border-2);
  }

  .a9-color-grid button {
    cursor: pointer;
  }

  .a9-color-clear {
    background: linear-gradient(135deg, white 46%, #ff7979 50%, white 54%);
  }

  .a9-color-tabs {
    display: flex;
    gap: 8px;
    margin: 14px 0 6px;
  }

  .a9-color-tabs button {
    padding: 0;
    color: var(--color-text-3);
    font: inherit;
    background: none;
    border: 0;
    cursor: pointer;
  }

  .a9-color-tabs button[aria-pressed='true'] {
    color: var(--color-text-1);
  }

  .a9-color-grid button:hover,
  .a9-color-grid button:focus-visible {
    outline: 2px solid rgb(var(--primary-6));
    outline-offset: -1px;
  }

  .a9-color-spectrum {
    width: 100%;
  }

  .a9-color-spectrum :deep(.arco-color-picker-input-wrapper),
  .a9-color-spectrum :deep(.arco-color-picker-preview) {
    display: none;
  }

  .a9-color-panel form {
    display: flex;
    gap: 6px;
    align-items: center;
    margin-top: 14px;
    padding-top: 10px;
    border-top: 1px solid var(--color-border-2);
  }

  .a9-color-panel .a9-color-error {
    margin: 6px 0 0;
    color: rgb(var(--danger-6));
    font-size: 12px;
  }

  .a9-color-preview {
    width: 23px;
  }

  .a9-color-hex {
    display: flex;
    flex: 1;
    gap: 2px;
    align-items: center;
    min-width: 0;
    height: 26px;
    border: 1px solid var(--color-border-2);
    padding-inline: 6px;
  }

  .a9-color-hex input {
    width: 100%;
    min-width: 0;
    color: var(--color-text-1);
    font: inherit;
    background: transparent;
    border: none;
  }
</style>
