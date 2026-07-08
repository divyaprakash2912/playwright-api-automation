import type { CatalogProduct, SyncProductsPayload, SyncProductsMultiLangPayload, MultiLanguageProduct } from '@/models/Catalog';
import { createCatalogHeaders } from '@/constants/headers';

export const CATALOG_SYNC_MAX_BATCH = 50;

export const CATALOG_SYNC_AVAILABILITY = ['in_stock', 'out_of_stock'] as const;

export const CATALOG_SYNC_CONDITIONS = ['new', 'refurbished', 'used'] as const;

let _counter = 1;

export function productUid(): string {
  return `test_prod_${Date.now()}_${_counter++}`;
}

export function catalogSyncAuthHeaders(overrides: Record<string, string> = {}): Record<string, string> {
  return {
    ...createCatalogHeaders(),
    ...overrides,
  };
}

export function buildCatalogProduct(overrides: Partial<CatalogProduct> = {}): CatalogProduct {
  return {
    id: productUid(),
    title: 'Test Product Title',
    description: 'Test product description for automation testing.',
    link: 'https://example.com/product/test',
    image_link: 'https://example.com/images/test.jpg',
    brand: 'TestBrand',
    brand_id: 'brand_001',
    category: 'Electronics',
    availability: 'in_stock',
    price: '999.00 INR',
    ...overrides,
  };
}

export function buildSyncProductsPayload(
  products: CatalogProduct[] = [buildCatalogProduct()],
): SyncProductsPayload {
  return { products };
}

export function buildSyncProductsMultiLangPayload(
  overrides: Partial<MultiLanguageProduct> = {},
): SyncProductsMultiLangPayload {
  return {
    products: [
      {
        id: productUid(),
        title: 'Test Product - हिंदी',
        description: 'परीक्षण उत्पाद विवरण',
        brand: 'TestBrand',
        language: 'hi',
        ...overrides,
      },
    ],
  };
}

export function buildBatchProducts(count: number): CatalogProduct[] {
  return Array.from({ length: count }, (_, i) =>
    buildCatalogProduct({
      id: `batch_prod_${Date.now()}_${i}`,
      title: `Batch Product ${i + 1}`,
    }),
  );
}
