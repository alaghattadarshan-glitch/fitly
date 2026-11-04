/**
 * FITLY Product & Brand Repository
 *
 * Handles brands, sizing charts, garment specs, and catalog queries.
 */

import { query, isNeonConfigured } from "../client";
import { BrandRow, ProductRow, GarmentMeasurementRow } from "../schema";

const inMemoryBrands = new Map<string, BrandRow>();
const inMemoryProducts = new Map<string, ProductRow>();
const inMemoryGarments = new Map<string, GarmentMeasurementRow[]>();

export const productRepository = {
  async getBrandBySlug(slug: string): Promise<BrandRow | null> {
    if (isNeonConfigured()) {
      const rows = await query<BrandRow>(
        `SELECT * FROM public.brands WHERE slug = $1 LIMIT 1`,
        [slug]
      );
      return rows[0] || null;
    }
    for (const b of inMemoryBrands.values()) {
      if (b.slug === slug) return b;
    }
    return null;
  },

  async listBrands(): Promise<BrandRow[]> {
    if (isNeonConfigured()) {
      return await query<BrandRow>(`SELECT * FROM public.brands ORDER BY name ASC`);
    }
    return Array.from(inMemoryBrands.values());
  },

  async getProductById(id: string): Promise<ProductRow | null> {
    if (isNeonConfigured()) {
      const rows = await query<ProductRow>(
        `SELECT * FROM public.products WHERE id = $1 LIMIT 1`,
        [id]
      );
      return rows[0] || null;
    }
    return inMemoryProducts.get(id) || null;
  },

  async getGarmentMeasurements(productId: string): Promise<GarmentMeasurementRow[]> {
    if (isNeonConfigured()) {
      return await query<GarmentMeasurementRow>(
        `SELECT * FROM public.garment_measurements WHERE product_id = $1`,
        [productId]
      );
    }
    return inMemoryGarments.get(productId) || [];
  },

  seedBrand(brand: BrandRow) {
    inMemoryBrands.set(brand.id, brand);
  },

  seedProduct(product: ProductRow) {
    inMemoryProducts.set(product.id, product);
  },

  seedGarmentMeasurements(productId: string, measurements: GarmentMeasurementRow[]) {
    inMemoryGarments.set(productId, measurements);
  },

  clearMemory() {
    inMemoryBrands.clear();
    inMemoryProducts.clear();
    inMemoryGarments.clear();
  },
};

