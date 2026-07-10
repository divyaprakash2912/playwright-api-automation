export interface ClickParams {
  client_id: string;
  cli_ubid: string;
  uclid: string;
  event_time?: string;
  device_id?: string;
  _ur?: string;
}

export interface OffsiteClickParams {
  atag: string;
  asvt: string;
  seller_id: string;
  client_id: string;
  event_time?: string;
  gclid?: string;
  fbclid?: string;
  utm_source?: string;
  utm_campaign?: string;
}

export interface ImpressionParams {
  uclid: string;
  client_id: string;
  cli_ubid: string;
  event_time?: string;
  position?: number;
  os_version?: string;
  os_name?: 'Android' | 'iOS' | 'Desktop' | 'm_web';
}

export interface AddToCartParams {
  client_id: string;
  cli_ubid: string;
  product_quantities: number;
  product_prices: string;
  sku_id: string;
  event_time?: string;
  seller_id?: string;
  store_id?: string;
  os_version?: string;
  os_name?: 'Android' | 'iOS' | 'Desktop' | 'm_web';
  advertising_id?: string;
  network?: string;
}

export interface ViewProductParams {
  client_id: string;
  cli_ubid: string;
  product_quantities: string;
  product_prices: string;
  sku_id: string;
  event_time?: string;
  seller_id?: string;
  store_id?: string;
  os_version?: string;
  os_name?: 'Android' | 'iOS' | 'Desktop' | 'm_web';
  advertising_id?: string;
  network?: string;
}

export interface PurchaseParams {
  client_id: string;
  cli_ubid: string;
  sales: string;
  item_identifier: string;
  product_quantities: string;
  sku_id: string;
  product_prices: string;
  event_time?: string;
  seller_id?: string;
  store_id?: string;
  os_name?: 'Android' | 'iOS' | 'Desktop' | 'm_web';
  os_version?: string;
  advertising_id?: string;
  event_source?: 'online' | 'offline';
  network?: string;
}

export interface VideoActionParams {
  uclid: string;
  client_id: string;
  cli_ubid: string;
  action_type: 'mute' | 'unmute';
  video_view_sec: number;
  event_time?: string;
}

export interface VideoProgressParams {
  uclid: string;
  client_id: string;
  cli_ubid: string;
  video_view_sec: number;
  video_duration_sec: number;
  event_time?: string;
}

// TrackM Mobile — Click Redirect
export interface ClickRedirectParams {
  client_id: string;
  redirect_url: string;
  uclid?: string;
  cli_ubid?: string;
  sku_id?: string;
  seller_id?: string;
  tag?: string;
  atag?: string;
  asvt?: string;
  svt?: string;
  event_time?: number;
  _osr?: string;
  _fbpId?: string;
}

// TrackM Mobile — Lead Event (pixel)
export interface LeadEventParams {
  client_id: string;
  lead_step?: 'funnel_impression' | 'viewproduct' | 'funnel_add2cart' | 'funnel_checkout' | 'funnel_salecomplete';
  cli_ubid?: string;
  uclid?: string;
  _ur?: string;
  asvt?: string;
  svt?: string;
  sku_id?: string;
  seller_id?: string;
  product_prices?: string;
  product_quantities?: string;
  sales?: string;
  currency?: string;
  item_identifier?: string;
  tracking_id?: string;
  event_time?: number;
}

// TrackM Mobile — Site/Page View (pixel)
export interface SiteEventParams {
  client_id: string;
  lead_step?: 'viewproduct';
  cli_ubid?: string;
  uclid?: string;
  _ur?: string;
  asvt?: string;
  svt?: string;
  sku_id?: string;
  sku_url?: string;
  ref_url?: string;
  tracking_id?: string;
  event_time?: number;
}

// TrackM Mobile — Batch Events
export interface BatchEvent {
  client_id: string;
  event_name: string;
  event_time?: number;
  cli_ubid?: string;
  uclid?: string;
  _ur?: string;
  asvt?: string;
  svt?: string;
  sku_id?: string;
  seller_id?: string;
  product_prices?: string;
  product_quantities?: string;
}

export interface BatchEventsRequest {
  events: BatchEvent[];
}

// TrackM Mobile — CAPI / Server Events
export interface CapiContent {
  id: string;
  quantity: number;
  item_price?: number;
}

export interface CapiCustomData {
  currency?: string;
  value?: number;
  content_ids?: (string | number)[];
  content_type?: 'product' | 'product_group';
  contents?: CapiContent[];
  num_items?: number;
  search_string?: string;
  predicted_ltv?: number;
  status?: boolean;
  order_id?: string;
}

export interface CapiUserData {
  external_id?: string | string[];
  madid?: string;
  client_ip_address?: string;
  client_user_agent?: string;
}

export interface CapiEvent {
  event_name: 'Purchase' | 'Lead' | 'AddToCart' | 'ViewContent' | 'InitiateCheckout'
    | 'AddPaymentInfo' | 'CompleteRegistration' | 'Contact' | 'CustomizeProduct'
    | 'Donate' | 'FindLocation' | 'Schedule' | 'Search' | 'StartTrial'
    | 'SubmitApplication' | 'Subscribe' | 'AddToWishlist';
  event_time: number;
  action_source: 'website' | 'app' | 'email' | 'phone_call' | 'chat'
    | 'physical_store' | 'business_messaging' | 'system_generated' | 'other';
  event_id?: string;
  event_source_url?: string;
  referrer_url?: string;
  customer_segmentation?: string;
  user_data: CapiUserData;
  custom_data?: CapiCustomData | null;
}

export interface CapiTrackRequest {
  pixel_id: string;
  data: CapiEvent[];
}

// TrackM Mobile — AppsFlyer Webhook
export interface AppsFlyerParams {
  client_id?: string;
  event_name?: string;
  event_time?: number;
  appsflyer_device_id?: string;
  idfa?: string;
  gaid?: string;
  advertising_id?: string;
  media_source?: string;
  campaign?: string;
  sku_id?: string;
  revenue?: string;
}

// TrackM Mobile — Click-to-Order
export interface C2OOrderItem {
  gtin?: string;
  quantity?: number;
  regularUnitPrice?: string;
  totalOrderItemPriceAfterDiscounts?: string;
}

export interface C2OOrder {
  id: string;
  customerId?: string;
  orderDate?: string;
  store_id?: string;
  orderItems: C2OOrderItem[];
}

export interface C2OOrdersRequest {
  orders: C2OOrder[];
}

// TrackM Mobile — Opt-Out
export interface OptOutParams {
  optout: 'true' | 'false';
  client_id?: string;
}

// TrackM Mobile — Audience Segment
export interface TSegmentParams {
  client_id: string;
  user_id: string;
  event: string;
  audience_id: string;
  audience_name: string;
  timestamp: string;
  idfa?: string;
  hash_email?: string;
  hash_phone?: string;
  device_id?: string;
}
