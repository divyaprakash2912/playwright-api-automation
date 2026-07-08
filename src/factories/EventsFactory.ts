import type {
  ClickParams,
  OffsiteClickParams,
  ImpressionParams,
  AddToCartParams,
  ViewProductParams,
  PurchaseParams,
  VideoActionParams,
  VideoProgressParams,
} from '@/models/Event';

const CLIENT_ID = process.env['CLIENT_ID'] ?? process.env['DEFAULT_RETAILER_ID'] ?? '303';

function epochMs(): string {
  return String(Date.now());
}

function shopperUid(): string {
  return `shopper_${Date.now()}_${Math.floor(Math.random() * 9999)}`;
}

function skuUid(): string {
  return `SKU_${Date.now()}_${Math.floor(Math.random() * 9999)}`;
}

export { epochMs, shopperUid, skuUid, CLIENT_ID };

export function buildClickParams(overrides: Partial<ClickParams> = {}): ClickParams {
  return { client_id: CLIENT_ID, cli_ubid: shopperUid(), uclid: 'test_uclid_001', ...overrides };
}

export function buildOffsiteClickParams(overrides: Partial<OffsiteClickParams> = {}): OffsiteClickParams {
  return { atag: 'test_atag_001', asvt: 'test_asvt_token_001', seller_id: 'seller_001', client_id: CLIENT_ID, ...overrides };
}

export function buildImpressionParams(overrides: Partial<ImpressionParams> = {}): ImpressionParams {
  return { uclid: 'test_uclid_001', client_id: CLIENT_ID, cli_ubid: shopperUid(), ...overrides };
}

export function buildAddToCartParams(overrides: Partial<AddToCartParams> = {}): AddToCartParams {
  return { client_id: CLIENT_ID, cli_ubid: shopperUid(), product_quantities: 1, product_prices: '999', sku_id: skuUid(), ...overrides };
}

export function buildViewProductParams(overrides: Partial<ViewProductParams> = {}): ViewProductParams {
  return { client_id: CLIENT_ID, cli_ubid: shopperUid(), product_quantities: '1', product_prices: '999', sku_id: skuUid(), ...overrides };
}

export function buildPurchaseParams(overrides: Partial<PurchaseParams> = {}): PurchaseParams {
  return { client_id: CLIENT_ID, cli_ubid: shopperUid(), sales: '1999', item_identifier: `ORD_${Date.now()}`, product_quantities: '1', sku_id: skuUid(), product_prices: '1999', ...overrides };
}

export function buildMultiSkuPurchaseParams(): PurchaseParams {
  return buildPurchaseParams({
    product_quantities: '2|1',
    sku_id: `${skuUid()}|${skuUid()}`,
    product_prices: '999|500',
    sales: '2498',
  });
}

export function buildVideoActionParams(overrides: Partial<VideoActionParams> = {}): VideoActionParams {
  return { uclid: 'test_uclid_001', client_id: CLIENT_ID, cli_ubid: shopperUid(), action_type: 'mute', video_view_sec: 15, ...overrides };
}

export function buildVideoProgressParams(overrides: Partial<VideoProgressParams> = {}): VideoProgressParams {
  return { uclid: 'test_uclid_001', client_id: CLIENT_ID, cli_ubid: shopperUid(), video_view_sec: 15, video_duration_sec: 30, ...overrides };
}
