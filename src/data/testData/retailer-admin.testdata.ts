export const AD_FORMAT_TYPES: string[] = [
  'IMAGE_AD', 'VIDEO_AD', 'PRODUCT_DISPLAY_AD', 'CAROUSEL_AD',
  'IN_STORE_AD', 'CTV_AD', 'CUSTOM_AD',
];

export const AD_UNIT_TYPES: string[] = ['AUCTION_ONLY', 'BLOCK_BUY_ONLY'];

export const PAGE_TYPES: string[] = [
  'FIRST_FOLD', 'SECOND_FOLD', 'THIRD_PLUS_FOLD',
];

export const VALID_AD_FORMAT_NAMES: string[] = [
  'Standard Banner',
  'Video Interstitial',
  'Product Carousel',
  'In-Store Display',
  'Connected TV Ad',
];

export const INVALID_AD_FORMAT_NAMES: { name: string; reason: string }[] = [
  { name: '',                             reason: 'empty name not allowed' },
  { name: 'A'.repeat(256),               reason: 'exceeds max length' },
  { name: '<script>alert(1)</script>',    reason: 'HTML injection not allowed' },
  { name: '   ',                          reason: 'whitespace-only name not allowed' },
];
