export interface CatalogProduct {
  id: string;
  title: string;
  description: string;
  link: string;
  image_link: string;
  brand: string;
  brand_id: string;
  category: string;
  availability: 'in_stock' | 'out_of_stock';
  price: string;
  store_id?: string;
  google_product_category?: string;
  secondary_categories?: string;
  category_id?: string;
  item_group_id?: string;
  udp_ids?: string[];
  mobile_link?: string;
  gtin?: string;
  sale_price?: string;
  seller_id?: string;
  condition?: 'new' | 'refurbished' | 'used';
  color?: string;
  is_deleted?: '0' | '1';
  custom_label_0?: string;
  custom_label_1?: string;
  custom_label_2?: string;
  custom_label_3?: string;
  custom_label_4?: string;
  product_rating?: number;
  product_review_count?: number;
  is_winning_buybox?: boolean;
}

export interface SyncProductsPayload {
  products: CatalogProduct[];
}

export interface MultiLanguageProduct {
  id: string;
  title: string;
  description: string;
  brand: string;
  language: string;
  link?: string;
  image_link?: string;
  brand_id?: string;
  category?: string;
  availability?: 'in_stock' | 'out_of_stock';
  price?: string;
  store_id?: string;
  google_product_category?: string;
  secondary_categories?: string;
  category_id?: string;
  item_group_id?: string;
  udp_ids?: string[];
  mobile_link?: string;
  gtin?: string;
  sale_price?: string;
  seller_id?: string;
  condition?: 'new' | 'refurbished' | 'used';
  color?: string;
  is_deleted?: '0' | '1';
  custom_label_0?: string;
  custom_label_1?: string;
  custom_label_2?: string;
  custom_label_3?: string;
  custom_label_4?: string;
  product_rating?: number;
  product_review_count?: number;
  is_winning_buybox?: boolean;
}

export interface SyncProductsMultiLangPayload {
  products: MultiLanguageProduct[];
}
