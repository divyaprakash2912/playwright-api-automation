export const VALID_CAMPAIGN_NAMES: string[] = [
  'Summer Sale Campaign 2024',
  'Brand Awareness Q1',
  'Retargeting - Homepage Visitors',
  'New Product Launch',
  'Holiday Season Promo',
  'Clearance Event Campaign',
];

export const INVALID_CAMPAIGN_NAMES: { name: string; reason: string }[] = [
  { name: '', reason: 'empty name' },
  { name: ' ', reason: 'whitespace only' },
  { name: 'a'.repeat(256), reason: 'exceeds max length' },
  { name: '<script>alert(1)</script>', reason: 'contains HTML/script tags' },
  { name: "'; DROP TABLE campaigns;--", reason: 'SQL injection attempt' },
];

export const BUDGET_TYPES: string[] = [
  'DAILY',
  'LIFETIME',
  'UNCAPPED',
];

export const BIDDING_STRATEGIES: string[] = [
  'MANUAL_CPC',
  'MANUAL_CPM',
  'TARGET_ROAS',
  'TARGET_CPA',
  'MAXIMIZE_CLICKS',
  'MAXIMIZE_CONVERSIONS',
];

export const CAMPAIGN_DATE_RANGES: { start: string; end: string }[] = [
  { start: '2024-01-01', end: '2024-03-31' },
  { start: '2024-04-01', end: '2024-06-30' },
  { start: '2024-07-01', end: '2024-09-30' },
  { start: '2024-10-01', end: '2024-12-31' },
  { start: '2024-11-01', end: '2024-11-30' },
];
