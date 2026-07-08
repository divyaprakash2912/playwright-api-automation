export const VALID_TAG_NAMES: string[] = [
  'high_value_shopper',
  'cart_abandoner',
  'frequent_buyer',
  'new_visitor',
  'loyalty_member',
  'price_sensitive',
];

export const INVALID_TAG_NAMES: { name: string; reason: string }[] = [
  { name: '', reason: 'empty name' },
  { name: ' ', reason: 'whitespace only' },
  { name: 'a'.repeat(129), reason: 'exceeds max length of 128 characters' },
  { name: 'tag with spaces!', reason: 'contains invalid special characters' },
  { name: '<script>xss</script>', reason: 'contains script tags' },
];

export const TAG_TYPES: string[] = [
  'BEHAVIORAL',
  'DEMOGRAPHIC',
  'CONTEXTUAL',
  'CUSTOM',
];

export const CLIENT_IDS: string[] = [
  'client_001',
  'client_002',
  'client_003',
  'client_test_qa',
];

export const SEGMENT_NAMES: string[] = [
  'High Value Shoppers - Q1 2024',
  'Cart Abandoners - Last 30 Days',
  'New Visitors - Homepage',
  'Loyalty Members Tier 1',
  'Price Sensitive Segment',
  'Seasonal Buyers - Holiday',
];
