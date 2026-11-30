import type { Product } from '../types/site';
import { publicAssetUrl } from '../services/siteApi';

/**
 * Collects unique resolved image URLs (thumbnail followed by gallery photos) for a product.
 */
export function collectProductPhotos(product: Product): string[] {
  const raw = [product.thumbnailUrl, ...(product.galleryUrls ?? [])];
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    const trimmed = typeof item === 'string' ? item.trim() : '';
    if (!trimmed) continue;
    const resolved = publicAssetUrl(trimmed);
    if (!resolved || seen.has(resolved)) continue;
    seen.add(resolved);
    unique.push(resolved);
  }
  return unique;
}
