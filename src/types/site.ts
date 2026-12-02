export type FontPresetId = 'editorial' | 'modern' | 'minimal' | 'warm';

export interface ThemeSettings {
  fontPreset: FontPresetId;
  primaryColor: string;
  accentColor: string;
  borderColor: string;
  backgroundColor: string;
  textColor: string;
  showGridLines: boolean;
}

export interface SiteSettings {
  brandName: string;
  heroBadge: string;
  heroTitlePrefix: string;
  heroTitleItalic: string;
  heroDescription: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroMetricLabel: string;
  heroMetricValue: string;
  heroMetricGrowth: string;
  heroVideoUrl?: string;
  aboutEyebrow: string;
  aboutTitle: string;
  aboutDescription: string;
  aboutCtaText: string;
  showcaseEyebrow: string;
  showcaseTitle: string;
  showcaseDescription: string;
  emptyStateTitle: string;
  emptyStateDescription: string;
  emptyStateCta: string;
  tiktokHandle: string;
  tiktokUrl: string;
  whatsappLabel?: string;
  whatsappUrl?: string;
  whatsappGreeting?: string;
  instagramHandle?: string;
  instagramUrl?: string;
  lynkUsername: string;
  lynkUrl: string;
  footerNote: string;
  projectsCountLabel?: string;
  serviceSpreadsheetTitle?: string;
  serviceSpreadsheetDesc?: string;
  serviceWebsiteTitle?: string;
  serviceWebsiteDesc?: string;
  heroFeaturedIds?: string[];
  theme?: ThemeSettings;
  updatedAt: string;
}

export interface PainPoint {
  id: string;
  title: string;
  description: string;
  formulaHint?: string;
  isVisible: boolean;
  sortOrder: number;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number | null;
  lynkUrl: string;
  checkoutUrl?: string;
  demoUrl?: string;
  hasDemo?: boolean;
  category: string;
  badge: string;
  formulaTag?: string;
  fileFormat?: string;
  thumbnailUrl?: string;
  galleryUrls?: string[];
  isVisible: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductDraft {
  name: string;
  description: string;
  price: number | null;
  lynkUrl: string;
  checkoutUrl?: string;
  demoUrl?: string;
  category: string;
  badge: string;
  formulaTag?: string;
  fileFormat?: string;
  thumbnailUrl?: string;
  galleryUrls?: string[];
  isVisible: boolean;
}

export interface AdminConfig {
  ownerName: string;
  pin: string;
}

export interface SiteDatabase {
  version: number;
  settings: SiteSettings;
  painPoints: PainPoint[];
  products: Product[];
  admin: AdminConfig;
}

export type PublicSitePayload = Omit<SiteDatabase, 'admin'> & {
  ownerName: string;
};

export interface LynkPullResult {
  ok: boolean;
  blocked?: boolean;
  status?: number;
  source: 'remote' | 'paste';
  message: string;
  items: ProductDraft[];
}

export interface DemoSheetTab {
  name: string;
  gid: string;
  isDefault?: boolean;
}

export type DemoAccessMode =
  | 'editor'
  | 'viewer'
  | 'restricted'
  | 'published'
  | 'external'
  | 'unknown';

export interface DemoInspectResult {
  ok: boolean;
  embedUrl: string;
  sheets: DemoSheetTab[];
  accessMode: DemoAccessMode;
  accessLabel: string;
}

export type AnalyticsEventType = 'web_view' | 'product_view' | 'product_click';

export interface ProductAnalyticsItem {
  productId: string;
  uniqueViews: number;
  uniqueClicks: number;
}

export interface AnalyticsSummary {
  totalUniqueWebViews: number;
  totalUniqueProductViews: number;
  totalUniqueProductClicks: number;
  products: ProductAnalyticsItem[];
  updatedAt: string;
}

export interface SiteFeedback {
  id: string;
  senderName: string;
  message: string;
  createdAt: string;
}

export interface FeedbackSubmitResult {
  ok: boolean;
  alreadySubmitted?: boolean;
  error?: string;
  item?: SiteFeedback;
}

export interface DaysheetLynkProduct {
  id: string;
  name: string;
  price: number | null;
  originalPrice: number | null;
  currency: string;
  imageUrl: string;
  productUrl: string;
  checkoutUrl: string;
  type: string;
  category?: string;
  badge?: string;
  features?: string[];
  description?: string;
  ratingText?: string;
}

export interface DaysheetCatalogResponse {
  ok: boolean;
  storeName: string;
  username: string;
  storeUrl: string;
  items: DaysheetLynkProduct[];
  cached?: boolean;
  error?: string;
}
