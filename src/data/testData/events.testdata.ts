export const EVENT_TYPES = [
  'click', 'impression', 'view_product', 'add_to_cart',
  'purchase', 'video_action', 'video_progress',
] as const;

export const VALID_PRODUCT_IDS: string[] = [
  'SKU_TEST_001', 'SKU_TEST_002', 'SKU_TEST_003',
  'PROD_ABC_100', 'PROD_XYZ_200',
];

export const VALID_SESSION_IDS: string[] = [
  'session_test_001', 'session_test_002', 'session_test_003',
  'shopper_abc123', 'shopper_xyz456',
];

export const VIDEO_ACTIONS: string[] = ['mute', 'unmute'];

export const PURCHASE_AMOUNTS: number[] = [99, 299, 499, 999, 1499, 1999, 4999];
