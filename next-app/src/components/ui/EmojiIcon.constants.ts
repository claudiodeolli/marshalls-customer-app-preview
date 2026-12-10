export const EMOJI_FILE_NAME_BY_ICON_NAME = {
  calendario: 'calendar_3d.png',
  relogio: 'three_oclock_3d.png',
  circuloVerde: 'green_circle_3d.png',
  aviso: 'warning_3d.png',
  carrinho: 'shopping_cart_3d.png',
  estetoscopio: 'stethoscope_3d.png',
  pessoa: 'bust_in_silhouette_3d.png',
  dinheiro: 'money_bag_3d.png',
  cartao: 'credit_card_3d.png',
  documento: 'page_facing_up_3d.png',
  confirmado: 'check_mark_button_3d.png',
  raio: 'high_voltage_3d.png',
  globo: 'globe_with_meridians_3d.png',
  prancheta: 'clipboard_3d.png',
  comprimido: 'pill_3d.png',
  microscopio: 'microscope_3d.png',
  clipe: 'paperclip_3d.png',
  bloco: 'memo_3d.png',
} as const;

export type EmojiIconName = keyof typeof EMOJI_FILE_NAME_BY_ICON_NAME;
