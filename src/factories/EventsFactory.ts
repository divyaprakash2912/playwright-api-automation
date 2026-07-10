import type {
  ClickParams,
  OffsiteClickParams,
  ImpressionParams,
  AddToCartParams,
  ViewProductParams,
  PurchaseParams,
  VideoActionParams,
  VideoProgressParams,
  ClickRedirectParams,
  LeadEventParams,
  SiteEventParams,
  BatchEvent,
  BatchEventsRequest,
  CapiTrackRequest,
  CapiEvent,
  CapiUserData,
  CapiCustomData,
  AppsFlyerParams,
  C2OOrdersRequest,
  C2OOrder,
  C2OOrderItem,
  OptOutParams,
  TSegmentParams,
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

// TrackM Mobile — new builders

export function buildClickRedirectParams(overrides: Partial<ClickRedirectParams> = {}): ClickRedirectParams {
  return { client_id: CLIENT_ID, redirect_url: 'https://shop.example.com/products/M111', uclid: 'test_uclid_001', ...overrides };
}

export function buildLeadEventParams(overrides: Partial<LeadEventParams> = {}): LeadEventParams {
  return { client_id: CLIENT_ID, cli_ubid: shopperUid(), lead_step: 'funnel_checkout', ...overrides };
}

export function buildSiteEventParams(overrides: Partial<SiteEventParams> = {}): SiteEventParams {
  return { client_id: CLIENT_ID, cli_ubid: shopperUid(), sku_id: skuUid(), sku_url: 'https://shop.example.com/products/M111', ...overrides };
}

export function buildBatchEvent(eventName: string, overrides: Partial<BatchEvent> = {}): BatchEvent {
  return { client_id: CLIENT_ID, event_name: eventName, cli_ubid: shopperUid(), event_time: Date.now(), ...overrides };
}

export function buildBatchEventsRequest(events: BatchEvent[]): BatchEventsRequest {
  return { events };
}

export function buildCapiUserData(overrides: Partial<CapiUserData> = {}): CapiUserData {
  return { external_id: shopperUid(), client_ip_address: '203.0.113.42', client_user_agent: 'Mozilla/5.0', ...overrides };
}

export function buildCapiCustomData(overrides: Partial<CapiCustomData> = {}): CapiCustomData {
  return { currency: 'usd', value: 300, ...overrides };
}

export function buildCapiEvent(overrides: Partial<CapiEvent> = {}): CapiEvent {
  return {
    event_name: 'Purchase',
    event_time: Math.floor(Date.now() / 1000),
    action_source: 'website',
    event_id: `evt_${Date.now()}`,
    user_data: buildCapiUserData(),
    custom_data: buildCapiCustomData({ contents: [{ id: skuUid(), quantity: 1, item_price: 100 }] }),
    ...overrides,
  };
}

export function buildCapiTrackRequest(numEvents = 1, overrides?: Partial<CapiEvent>): CapiTrackRequest {
  const data: CapiEvent[] = [];
  for (let i = 0; i < numEvents; i++) {
    data.push(buildCapiEvent({ ...overrides, event_id: `evt_${Date.now()}_${i}` }));
  }
  return { pixel_id: CLIENT_ID, data };
}

export function buildAppsFlyerParams(overrides: Partial<AppsFlyerParams> = {}): AppsFlyerParams {
  return {
    client_id: CLIENT_ID,
    event_name: 'af_purchase',
    event_time: Date.now(),
    appsflyer_device_id: '1718037600000-7841920',
    advertising_id: '38400000-8cf0-11bd-b23e-10b96e40000d',
    ...overrides,
  };
}

export function buildC2OOrderItem(overrides: Partial<C2OOrderItem> = {}): C2OOrderItem {
  return { gtin: skuUid(), quantity: 1, regularUnitPrice: '100', totalOrderItemPriceAfterDiscounts: '90', ...overrides };
}

export function buildC2OOrder(overrides: Partial<C2OOrder> = {}): C2OOrder {
  return { id: `ORD_${Date.now()}`, customerId: shopperUid(), orderItems: [buildC2OOrderItem()], ...overrides };
}

export function buildC2OOrdersRequest(orders: C2OOrder[]): C2OOrdersRequest {
  return { orders };
}

export function buildOptOutParams(optout: 'true' | 'false', clientId?: string): OptOutParams {
  return { optout, client_id: clientId ?? CLIENT_ID };
}

export function buildTSegmentParams(overrides: Partial<TSegmentParams> = {}): TSegmentParams {
  return {
    client_id: CLIENT_ID,
    user_id: shopperUid(),
    event: 'add',
    audience_id: 'aud_test_001',
    audience_name: 'Test Segment',
    timestamp: String(Date.now()),
    ...overrides,
  };
}
