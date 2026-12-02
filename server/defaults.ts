import type { SiteDatabase } from '../src/types/site.js';
import { createDefaultProducts } from '../src/data/lynkCatalog.js';
import { createDefaultPainPoints, createDefaultSiteSettings } from '../src/config/siteConfig.js';

export function createDefaultDatabase(ownerName = 'Admin', ownerPin = ''): SiteDatabase {
  const timestamp = new Date().toISOString();
  return {
    version: 1,
    settings: createDefaultSiteSettings(timestamp),
    painPoints: createDefaultPainPoints(),
    products: createDefaultProducts(timestamp),
    admin: {
      ownerName,
      pin: ownerPin,
    },
  };
}
