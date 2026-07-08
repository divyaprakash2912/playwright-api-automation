export interface ClickParams {
  client_id: string;
  cli_ubid: string;
  uclid: string;
  event_time?: string;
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
