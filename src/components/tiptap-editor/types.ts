import type { Extensions, JSONContent } from '@tiptap/core';
import type { ImageCropOptions } from '../image-cropper/types';
import type { FileItem, FilePickerAdapter, FileType } from '../../services/types';

export type TiptapValueFormat = 'html' | 'json';
export type TiptapDocument = JSONContent & { type: 'doc'; content: JSONContent[] };
export type TiptapEditorValue<F extends TiptapValueFormat> = F extends 'json' ? TiptapDocument : string;

export interface TiptapContentError {
  phase: 'initial' | 'update';
  reason: 'format-mismatch' | 'invalid-document' | 'transaction-rejected';
  cause?: unknown;
}

export type TiptapImageDisplay = 'block' | 'inline';
export type TiptapMediaAlign = 'left' | 'center' | 'right';
export type TiptapBlockWidth = 'natural' | '25%' | '50%' | '75%' | '100%';
export type TiptapInlineImageSize = '1em' | '1.25em' | '1.5em' | '2em';
export type TiptapAudioWidth = 'compact' | 'standard' | 'full';
export type TiptapMediaOperation = 'insert' | 'replace';
export type TiptapMediaErrorReason = 'invalid-selection' | 'command-failed';

export interface TiptapImageUploadState {
  pending: number;
  uploading: number;
  failed: number;
  canSave: boolean;
  cropCommitPending?: boolean;
}

export interface TiptapImageUploadError {
  source: 'paste' | 'drop';
  file: File;
  reason: 'upload-unavailable' | 'unsupported-image' | 'upload-failed' | 'invalid-result' | 'insert-failed';
  cause?: unknown;
}

export interface TiptapPasteWarning {
  reason: 'unsupported-image';
  count: number;
}

export interface TiptapMediaError {
  operation: TiptapMediaOperation;
  mediaType: Extract<FileType, 'image' | 'video' | 'audio'>;
  reason: TiptapMediaErrorReason;
  /** 本次选择或命令实际处理的素材。 */
  attemptedItems: FileItem[];
  /** 最终校验拒绝的素材；命令执行失败时为空。 */
  rejectedItems: FileItem[];
  cause?: unknown;
}

export type TiptapImageCropOptions = ImageCropOptions & {
  readSource(context: { src: string; signal: AbortSignal }): Promise<File>;
  aspectRatioMode?: 'free' | 'original';
};
export interface TiptapImageCropError {
  phase: 'read' | 'crop' | 'upload' | 'commit';
  cause: unknown;
}

interface TiptapEditorCommonProps {
  toolbarLayout?: 'default' | 'compact';
  toolbarTarget?: HTMLElement | null;
  toolbarSplit?: boolean;
  additionalExtensions?: Extensions;
  showHighlight?: boolean;
  showAudio?: boolean;
  showAttachment?: boolean;
  imageCrop?: TiptapImageCropOptions;
  placeholder?: string;
  disabled?: boolean;
  readonly?: boolean;
  minHeight?: number | string;
  maxHeight?: number | string;
  maxLength?: number;
  showWordCount?: boolean;
  service?: FilePickerAdapter;
  /** Enable image upload in the picker. Defaults to false and requires upload capability when enabled. */
  canUploadImage?: boolean;
  /** Enable video upload in the picker. Defaults to false and requires upload capability when enabled. */
  canUploadVideo?: boolean;
  /** Enable audio upload in the picker. Defaults to false and requires upload capability when enabled. */
  canUploadAudio?: boolean;
  canUploadAttachment?: boolean;
  canCreateGroup?: boolean;
  canDeleteFiles?: boolean;
  canMoveFiles?: boolean;
  defaultImageDisplay?: TiptapImageDisplay;
}

/** JSON models require an explicit format; omitting the format always selects HTML at runtime. */
export type ATiptapEditorProps<F extends TiptapValueFormat = 'html'> = TiptapEditorCommonProps &
  (F extends 'json'
    ? { valueFormat: F; modelValue?: TiptapDocument; documentAttributes?: never }
    : { valueFormat?: F; modelValue?: string; documentAttributes?: Record<string, unknown> });

export interface ATiptapEditorExposed {
  cancelImageCrop(): void;
  focus(): boolean | undefined;
  clear(): boolean | undefined;
  getHTML(): string;
  getJSON(): TiptapDocument;
  getImageUploadState(): TiptapImageUploadState;
}
