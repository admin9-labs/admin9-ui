import './compact-popup.less';

export const compactPanelPopup = {
  position: 'bl',
  popupOffset: 4,
  showArrow: false,
  contentClass: 'a9-editor-popup',
} as const;

export const compactListPopup = {
  ...compactPanelPopup,
  contentClass: 'a9-editor-popup a9-editor-popup-list',
};
