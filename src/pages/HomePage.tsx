import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  FileSpreadsheet,
  Globe,
  MessageCircle,
  MessageSquarePlus,
  Play,
  Search,
  Send,
  ShoppingBag,
  Tag,
} from 'lucide-react';
import type { Product, PublicSitePayload } from '../types/site';
import { ProductCard } from '../components/ProductCard';
import { FloatingWhatsApp } from '../components/FloatingWhatsApp';
import { ScrollReveal, type RevealDirection } from '../components/ScrollReveal';
import { DaySheetLogo } from '../components/DaySheetLogo';
import { ExcelLoversLogo } from '../components/ExcelLoversLogo';
import { InstagramIcon, TikTokIcon, WhatsAppIcon } from '../components/SocialIcons';
import { PaginationControls, paginateItems } from '../components/PaginationControls';
import { SITE_BRAND, STOREFRONT_CONFIG } from '../config/siteConfig';
import {
  fetchFeedbackStatus,
  formatRupiah,
  normalizeExternalUrl,
  publicAssetUrl,
  resolveWhatsAppUrl,
  submitSiteFeedback,
  trackAnalyticsEvent,
} from '../services/siteApi';

const ProductDetailModal = lazy(() =>
  import('../components/ProductDetailModal').then((mod) => ({ default: mod.ProductDetailModal })),
);
const DemoModal = lazy(() =>
  import('../components/DemoModal').then((mod) => ({ default: mod.DemoModal })),
);
const DaysheetCatalogSection = lazy(() =>
  import('../components/DaysheetCatalogSection').then((mod) => ({
    default: mod.DaysheetCatalogSection,
  })),
);

interface HomePageProps {
  data: PublicSitePayload;
  entranceReady?: boolean;
}

type SortOption = 'default' | 'price-asc' | 'price-desc' | 'name';

const STOREFRONT_PAGE_SIZE = STOREFRONT_CONFIG.pageSize;

export const HomePage: React.FC<HomePageProps> = ({ data, entranceReady = true }) => {
  const { settings, painPoints, products } = data;
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [etalaseFadingOut, setEtalaseFadingOut] = useState(false);
  const [etalaseAnimKey, setEtalaseAnimKey] = useState(0);
  const etalaseFadeTimerRef = useRef<number | null>(null);
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const categoryMenuRef = useRef<HTMLDivElement | null>(null);
  const etalaseSectionRef = useRef<HTMLElement | null>(null);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [demoProduct, setDemoProduct] = useState<Product | null>(null);
  const [feedbackName, setFeedbackName] = useState('');
  const [feedbackTopic, setFeedbackTopic] = useState<string>(STOREFRONT_CONFIG.feedbackTopics[0]);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [feedbackWebsite, setFeedbackWebsite] = useState('');
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
  const [feedbackError, setFeedbackError] = useState('');
  const [feedbackSuccess, setFeedbackSuccess] = useState(false);

  useEffect(() => {
    const runIdleTasks = () => {
      void trackAnalyticsEvent('web_view');
      void fetchFeedbackStatus().then((already) => {
        if (already) setFeedbackSubmitted(true);
      });
    };
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      const idleId = win.requestIdleCallback(runIdleTasks, { timeout: 1500 });
      return () => win.cancelIdleCallback?.(idleId);
    }
    const timer = window.setTimeout(runIdleTasks, 800);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!categoryMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        categoryMenuRef.current &&
        !categoryMenuRef.current.contains(event.target as Node)
      ) {
        setCategoryMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setCategoryMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [categoryMenuOpen]);

  const handleInspectProduct = useCallback((product: Product) => {
    void trackAnalyticsEvent('product_view', product.id);
    setActiveProduct(product);
  }, []);

  const handleOpenDemo = useCallback((product: Product) => {
    void trackAnalyticsEvent('product_view', product.id);
    void trackAnalyticsEvent('product_click', product.id);
    setDemoProduct(product);
  }, []);

  const handleCloseDetail = useCallback(() => setActiveProduct(null), []);
  const handleCloseDemo = useCallback(() => setDemoProduct(null), []);

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (feedbackSubmitted || feedbackSubmitting) return;
    setFeedbackError('');

    const trimmed = feedbackMessage.trim();
    if (trimmed.length < 5) {
      setFeedbackError('Tulis masukan minimal 5 karakter terlebih dahulu.');
      return;
    }
    if (trimmed.length > 600) {
      setFeedbackError('Masukan maksimal 600 karakter.');
      return;
    }

    setFeedbackSubmitting(true);
    try {
      const taggedMessage = `[${feedbackTopic}] ${trimmed}`.slice(0, 600);
      const res = await submitSiteFeedback({
        senderName: feedbackName,
        message: taggedMessage,
        website: feedbackWebsite,
      });
      if (res.ok) {
        setFeedbackSubmitted(true);
        setFeedbackSuccess(true);
        setFeedbackMessage('');
      } else {
        if (res.alreadySubmitted) {
          setFeedbackSubmitted(true);
        }
        setFeedbackError(res.error || 'Masukan gagal dikirim.');
      }
    } finally {
      setFeedbackSubmitting(false);
    }
  };

  const visiblePainPoints = useMemo(
    () => painPoints.filter((item) => item.isVisible !== false),
    [painPoints],
  );

  const visibleProducts = useMemo(
    () => products.filter((item) => item.isVisible !== false),
    [products],
  );

  const featuredHeroProducts = useMemo(() => {
    const configuredIds = Array.isArray(settings.heroFeaturedIds)
      ? settings.heroFeaturedIds.filter(Boolean)
      : [];
    const picked: Product[] = [];
    const seenIds = new Set<string>();

    for (const id of configuredIds) {
      const match = visibleProducts.find((p) => p.id === id);
      if (match && !seenIds.has(match.id)) {
        picked.push(match);
        seenIds.add(match.id);
      }
      if (picked.length >= 3) break;
    }

    if (picked.length < 3) {
      for (const p of visibleProducts) {
        if (seenIds.has(p.id)) continue;
        if (p.hasDemo || Boolean(p.demoUrl?.trim())) {
          picked.push(p);
          seenIds.add(p.id);
        }
        if (picked.length >= 3) break;
      }
    }

    if (picked.length < 3) {
      for (const p of visibleProducts) {
        if (seenIds.has(p.id)) continue;
        picked.push(p);
        seenIds.add(p.id);
        if (picked.length >= 3) break;
      }
    }

    return picked;
  }, [visibleProducts, settings.heroFeaturedIds]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of visibleProducts) {
      const cat = p.category.trim() || 'Umum';
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }
    return counts;
  }, [visibleProducts]);

  const categories = useMemo(
    () => ['Semua', ...Array.from(categoryCounts.keys())],
    [categoryCounts],
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = visibleProducts.filter((product) => {
      const matchesCategory =
        selectedCategory === 'Semua' || (product.category.trim() || 'Umum') === selectedCategory;
      const matchesSearch =
        !q ||
        product.name.toLowerCase().includes(q) ||
        product.description.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort(
        (a, b) => (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER),
      );
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    }
    if (sortBy === 'name') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name, 'id'));
    }

    // Default order: show chosen top-3 Hero products first at the top of the storefront
    const featuredOrder = new Map<string, number>();
    featuredHeroProducts.forEach((p, idx) => featuredOrder.set(p.id, idx));
    return [...list].sort((a, b) => {
      const rankA = featuredOrder.get(a.id);
      const rankB = featuredOrder.get(b.id);
      if (rankA !== undefined && rankB !== undefined) return rankA - rankB;
      if (rankA !== undefined) return -1;
      if (rankB !== undefined) return 1;
      return 0;
    });
  }, [visibleProducts, selectedCategory, searchQuery, sortBy, featuredHeroProducts]);

  useEffect(() => {
    return () => {
      if (etalaseFadeTimerRef.current !== null) {
        window.clearTimeout(etalaseFadeTimerRef.current);
      }
    };
  }, []);

  const runEtalaseFadeTransition = useCallback(
    (applyChange: () => void, scrollToTop = false) => {
      if (etalaseFadeTimerRef.current !== null) {
        window.clearTimeout(etalaseFadeTimerRef.current);
      }
      setEtalaseFadingOut(true);
      etalaseFadeTimerRef.current = window.setTimeout(() => {
        etalaseFadeTimerRef.current = null;
        applyChange();
        setEtalaseAnimKey((prev) => prev + 1);
        if (scrollToTop) {
          etalaseSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        window.requestAnimationFrame(() => {
          setEtalaseFadingOut(false);
        });
      }, 260);
    },
    [],
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, searchQuery, sortBy]);

  const { safePage, pageItems: paginatedProducts } = useMemo(
    () => paginateItems(filteredProducts, currentPage, STOREFRONT_PAGE_SIZE),
    [filteredProducts, currentPage],
  );

  const handlePageChange = (page: number) => {
    if (page === safePage) return;
    runEtalaseFadeTransition(() => setCurrentPage(page), true);
  };

  const tiktokHref = settings.tiktokUrl?.trim() ? normalizeExternalUrl(settings.tiktokUrl) : '';
  const lynkHref = normalizeExternalUrl(settings.lynkUrl, 'https://lynk.id');
  const whatsappHref = resolveWhatsAppUrl(
    settings.whatsappUrl,
    settings.whatsappGreeting?.trim() ||
    `Halo ${settings.brandName || 'Excel Lovers'}, saya ingin konsultasi seputar template & layanannya.`,
  );
  const instagramHref = settings.instagramUrl?.trim()
    ? normalizeExternalUrl(settings.instagramUrl, 'https://www.instagram.com/')
    : '';
  const primaryContactHref = whatsappHref || tiktokHref || instagramHref || '#tentang';
  const projectsLabel = settings.projectsCountLabel?.trim() || '150+';
  const currentYear = new Date().getFullYear();

  return (
    <div className="min-h-screen t-bg t-text flex flex-col overflow-x-clip">
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-40 border-b t-border bg-white/95 t-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Excel Lovers Logo (tidak ngelink) */}
            <ExcelLoversLogo className="h-6 sm:h-7" />

            <span className="text-xs font-bold t-accent-text select-none">×</span>

            {/* Hanya logo & tulisan Daysheet. yang ngelink ke daysheet.id */}
            <a
              href={SITE_BRAND.partnerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center transition-opacity hover:opacity-80"
              title={`Kunjungi ${SITE_BRAND.partnerName}`}
            >
              <DaySheetLogo size="sm" />
            </a>
          </div>

          <nav className="hidden lg:flex items-center gap-7 text-sm font-semibold t-text">
            <a href="#layanan" className="hover:opacity-75 transition-opacity">
              Layanan
            </a>
            <a
              href="#etalase"
              className="inline-flex items-center gap-1.5 hover:opacity-75 transition-opacity"
            >
              <span>Etalase</span>
              <span className="rounded-full border t-border t-soft px-2 py-0.5 text-[11px] font-bold t-primary-text">
                {visibleProducts.length}
              </span>
            </a>
            <a href="#tentang" className="hover:opacity-75 transition-opacity">
              Tentang
            </a>
          </nav>

          {tiktokHref ? (
            <a
              href={tiktokHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full t-primary-bg px-4 py-2 text-xs font-semibold text-white shadow-xs transition-opacity hover:opacity-90"
            >
              <TikTokIcon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Konsultasi</span>
              <span>{settings.tiktokHandle || 'TikTok'}</span>
            </a>
          ) : whatsappHref ? (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#128C7E] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-opacity hover:opacity-90"
            >
              <WhatsAppIcon className="h-3.5 w-3.5" />
              <span>{settings.whatsappLabel || 'WhatsApp'}</span>
            </a>
          ) : instagramHref ? (
            <a
              href={instagramHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full t-primary-bg px-4 py-2 text-xs font-semibold text-white shadow-xs transition-opacity hover:opacity-90"
            >
              <InstagramIcon className="h-3.5 w-3.5" />
              <span>{settings.instagramHandle || 'Instagram'}</span>
            </a>
          ) : (
            <a
              href="#tentang"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full t-primary-bg px-4 py-2 text-xs font-semibold text-white shadow-xs transition-opacity hover:opacity-90"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>Konsultasi</span>
            </a>
          )}
        </div>
      </header>

      <main className="flex-1">
        {/* 1. Hero Section — Clean Editorial Studio Layout */}
        <section className="t-bg excel-grid-bg">
          <div className="mx-auto max-w-6xl px-4 pt-12 pb-14 sm:px-6 sm:pt-16 sm:pb-20">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-7">
                <ScrollReveal direction="blur-left" ready={entranceReady} delayMs={60}>
                  {settings.heroBadge ? (
                  <p className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider t-accent-text">
                    <span className="h-[2px] w-6 rounded-full t-accent-bg" aria-hidden="true" />
                    <span>{settings.heroBadge}</span>
                  </p>
                ) : null}

                <h1 className="font-editorial text-4xl font-bold tracking-tight t-text sm:text-5xl lg:text-[3.4rem] lg:leading-[1.1]">
                  {settings.heroTitlePrefix}{' '}
                  <span className="italic font-semibold t-accent-text">
                    {settings.heroTitleItalic}
                  </span>
                </h1>

                <p className="mt-5 max-w-xl text-[15px] leading-[1.7] t-text opacity-80 sm:text-[17px]">
                  {settings.heroDescription}
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <a
                    href="#etalase"
                    className="cute-pill inline-flex items-center gap-2 rounded-xl t-gradient-btn px-6 py-3 text-sm font-semibold shadow-sm hover:opacity-95"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    <span>{settings.heroPrimaryCta}</span>
                    <ArrowRight className="h-4 w-4" />
                  </a>

                  <a
                    href={tiktokHref || primaryContactHref}
                    target={(tiktokHref || primaryContactHref).startsWith('#') ? undefined : '_blank'}
                    rel={(tiktokHref || primaryContactHref).startsWith('#') ? undefined : 'noopener noreferrer'}
                    className="cute-pill inline-flex items-center gap-2 rounded-xl border t-border t-surface px-6 py-3 text-sm font-semibold t-primary-text hover:t-soft"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>{settings.heroSecondaryCta}</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                </div>

                {/* Clean Typographic Studio Metrics */}
                <div className="mt-9 grid grid-cols-3 gap-4 border-t t-border pt-6 sm:max-w-lg">
                  <div>
                    <span className="block font-editorial text-xl font-bold t-primary-text sm:text-2xl">
                      {projectsLabel}
                    </span>
                    <span className="mt-0.5 block text-xs font-medium t-text opacity-70">
                      Project Selesai
                    </span>
                  </div>

                  <div>
                    <span className="block font-editorial text-xl font-bold t-text sm:text-2xl">
                      Olah Data
                    </span>
                    <span className="mt-0.5 block text-xs font-medium t-text opacity-70">
                      Excel &amp; Sheets
                    </span>
                  </div>

                  <div>
                    <span className="block font-editorial text-xl font-bold text-[#0E8A7C] sm:text-2xl">
                      Website
                    </span>
                    <span className="mt-0.5 block text-xs font-medium t-text opacity-70">
                      Profil &amp; Admin
                    </span>
                  </div>
                </div>
                </ScrollReveal>
              </div>

              {/* Right Column: Custom Video (if configured) or Clean Featured Real Catalog Preview */}
              <div className="lg:col-span-5">
                <ScrollReveal direction="blur-right" ready={entranceReady} delayMs={240}>
                {settings.heroVideoUrl?.trim() ? (
                  <div className="overflow-hidden rounded-2xl border t-border t-surface shadow-sm">
                    <video
                      src={settings.heroVideoUrl}
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="h-72 w-full object-cover sm:h-80"
                    />
                  </div>
                ) : featuredHeroProducts.length > 0 ? (
                  <div className="cute-card overflow-hidden p-4 sm:p-5">
                    <div className="flex items-center justify-between border-b t-border pb-3">
                      <span className="text-xs font-bold uppercase tracking-wider t-primary-text">
                        Pilihan Populer di Etalase
                      </span>
                      <a
                        href="#etalase"
                        className="inline-flex items-center gap-1 text-xs font-semibold t-accent-text hover:underline"
                      >
                        <span>Lihat semua ({visibleProducts.length})</span>
                        <ArrowRight className="h-3 w-3" />
                      </a>
                    </div>

                    <div className="mt-3 divide-y divide-[var(--theme-border)]/70">
                      {featuredHeroProducts.map((item, idx) => {
                        const cover = item.thumbnailUrl ? publicAssetUrl(item.thumbnailUrl) : '';
                        const priceText = formatRupiah(item.price);
                        return (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                          >
                            <button
                              type="button"
                              onClick={() => handleInspectProduct(item)}
                              className="flex min-w-0 flex-1 items-center gap-3 text-left group"
                            >
                              {cover ? (
                                <img
                                  src={cover}
                                  alt={item.name}
                                  width={56}
                                  height={56}
                                  loading="eager"
                                  fetchPriority={idx === 0 ? 'high' : undefined}
                                  decoding="async"
                                  className="h-14 w-14 shrink-0 rounded-xl border t-border bg-white object-contain p-1"
                                />
                              ) : (
                                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border t-border t-soft t-primary-text">
                                  <FileSpreadsheet className="h-5 w-5" />
                                </span>
                              )}

                              <div className="min-w-0">
                                <span className="block truncate text-[10px] font-semibold uppercase tracking-wide t-accent-text">
                                  {item.category}
                                </span>
                                <span className="block truncate font-editorial text-sm font-bold t-text group-hover:underline">
                                  {item.name}
                                </span>
                                <span className="mt-0.5 block text-xs font-semibold t-primary-text">
                                  {priceText || 'Konsultasi'}
                                </span>
                              </div>
                            </button>

                            {item.hasDemo || item.demoUrl ? (
                              <button
                                type="button"
                                onClick={() => handleOpenDemo(item)}
                                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#99E2D8] bg-[#F0FDFA] px-2.5 py-1.5 text-[11px] font-semibold text-[#0E8A7C] hover:bg-[#CCFBF1]"
                                title="Coba demo sheet"
                              >
                                <Play className="h-3 w-3 fill-current" />
                                <span>Demo</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleInspectProduct(item)}
                                className="shrink-0 rounded-lg border t-border t-surface px-2.5 py-1.5 text-[11px] font-semibold t-primary-text hover:t-soft"
                              >
                                Detail
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
                </ScrollReveal>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Layanan Utama — Simple & Crisp 2-Card Row */}
        <section id="layanan" className="border-y t-border t-soft py-12 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <ScrollReveal direction="blur">
              <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider t-accent-text">
                    {projectsLabel} Project Selesai
                  </span>
                  <h2 className="mt-1 font-editorial text-2xl font-bold t-text sm:text-3xl">
                    Pengolahan Data &amp; Jasa Pembuatan Website
                  </h2>
                </div>
              </div>
            </ScrollReveal>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
              <ScrollReveal direction="left" delayMs={80}>
                <div className="cute-card flex h-full flex-col justify-between p-6 sm:p-7 hover:-translate-y-0.5">
                  <div>
                    <div className="flex items-center gap-3.5">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border t-border t-soft t-primary-text">
                        <FileSpreadsheet className="h-5 w-5" />
                      </span>
                      <h3 className="font-editorial text-xl font-bold t-text">
                        {settings.serviceSpreadsheetTitle || 'Pengolahan Data & Spreadsheet'}
                      </h3>
                    </div>
                    <p className="mt-3.5 text-[14.5px] leading-[1.7] t-text opacity-80">
                      {settings.serviceSpreadsheetDesc ||
                        'Catatan kas harian, tracker stok otomatis, dan rekap penjualan bulanan berbasis Excel atau Google Sheets.'}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t t-border pt-4 text-xs font-semibold">
                    <span className="inline-flex items-center gap-1.5 t-text opacity-75">
                      <CheckCircle2 className="h-3.5 w-3.5 t-accent-text" />
                      Siap pakai &amp; rapi
                    </span>
                    <a
                      href="#etalase"
                      onClick={() => setSelectedCategory('Semua')}
                      className="inline-flex items-center gap-1 t-primary-text hover:opacity-80"
                    >
                      <span>Lihat etalase</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </ScrollReveal>

              <ScrollReveal direction="right" delayMs={180}>
                <div className="cute-card flex h-full flex-col justify-between p-6 sm:p-7 hover:-translate-y-0.5">
                  <div>
                    <div className="flex items-center gap-3.5">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0E8A7C] to-[#56A8F5] text-white shadow-xs">
                        <Globe className="h-5 w-5" />
                      </span>
                      <h3 className="font-editorial text-xl font-bold t-text">
                        {settings.serviceWebsiteTitle || 'Jasa Pembuatan Website'}
                      </h3>
                    </div>
                    <p className="mt-3.5 text-[14.5px] leading-[1.7] t-text opacity-80">
                      {settings.serviceWebsiteDesc ||
                        'Website profil usaha, etalase katalog, landing page, lengkap dengan panel admin agar mudah dikelola sendiri.'}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t t-border pt-4 text-xs font-semibold">
                    <span className="inline-flex items-center gap-1.5 t-text opacity-75">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#0E8A7C]" />
                      Responsif di HP &amp; laptop
                    </span>
                    <a
                      href={primaryContactHref}
                      target={primaryContactHref.startsWith('#') ? undefined : '_blank'}
                      rel={primaryContactHref.startsWith('#') ? undefined : 'noopener noreferrer'}
                      className="inline-flex items-center gap-1 text-[#0E8A7C] hover:opacity-80"
                    >
                      <span>Konsultasi</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </ScrollReveal>
            </div>
          </div>
        </section>

        {/* 3. Etalase Produk & Jasa */}
        <section id="etalase" ref={etalaseSectionRef} className="t-surface py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <ScrollReveal direction="blur">
              <div className="max-w-xl">
                <span className="inline-block rounded-full border t-border t-soft px-3.5 py-1 text-xs font-bold uppercase tracking-wider t-primary-text">
                  {settings.showcaseEyebrow}
                </span>
                <h2 className="mt-2.5 font-editorial text-3xl font-bold tracking-tight t-text sm:text-4xl">
                  {settings.showcaseTitle}
                </h2>
                <p className="mt-2.5 max-w-2xl text-[15px] leading-[1.7] t-text opacity-80 sm:text-base">
                  {settings.showcaseDescription
                    ?.replace(/\s*dan melanjutkan lewat Lynk\.id\.?/gi, '.')
                    .replace(/\s*via Lynk\.id\.?/gi, '.')
                    .trim() || settings.showcaseDescription}
                </p>
              </div>
            </ScrollReveal>

            {visibleProducts.length > 0 ? (
              <>
                <ScrollReveal direction="up" delayMs={80} className="relative z-20">
                  <div className="mt-7 flex flex-col gap-2.5 rounded-3xl border t-border t-bg p-3 sm:flex-row sm:items-center sm:justify-between shadow-2xs">
                  {/* Cute Category Dropdown */}
                  <div ref={categoryMenuRef} className="relative w-full sm:w-auto sm:min-w-[250px]">
                    <button
                      type="button"
                      onClick={() => setCategoryMenuOpen((prev) => !prev)}
                      aria-haspopup="listbox"
                      aria-expanded={categoryMenuOpen}
                      className="cute-pill flex w-full items-center justify-between gap-2.5 rounded-full border t-border t-surface px-4 py-2 text-xs font-semibold t-text shadow-2xs hover:t-soft"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full t-soft t-primary-text">
                          <Tag className="h-3 w-3" />
                        </span>
                        <span className="truncate">
                          {selectedCategory === 'Semua' ? 'Semua Kategori' : selectedCategory}
                        </span>
                      </span>

                      <span className="flex items-center gap-1.5 shrink-0">
                        <span className="rounded-full t-primary-bg px-2 py-0.5 text-[10px] font-bold text-white">
                          {selectedCategory === 'Semua'
                            ? visibleProducts.length
                            : categoryCounts.get(selectedCategory) || 0}
                        </span>
                        <ChevronDown
                          className={`h-3.5 w-3.5 t-primary-text transition-transform duration-200 ${categoryMenuOpen ? 'rotate-180' : ''
                            }`}
                        />
                      </span>
                    </button>

                    {categoryMenuOpen ? (
                      <div
                        role="listbox"
                        aria-label="Pilih kategori template"
                        className="cute-card absolute left-0 right-0 z-30 mt-2 max-h-72 overflow-y-auto p-1.5 t-surface shadow-lg sm:w-72"
                      >
                        {categories.map((cat) => {
                          const active = selectedCategory === cat;
                          const count =
                            cat === 'Semua' ? visibleProducts.length : categoryCounts.get(cat) || 0;
                          const label = cat === 'Semua' ? 'Semua Kategori' : cat;
                          return (
                            <button
                              key={cat}
                              type="button"
                              role="option"
                              aria-selected={active}
                              onClick={() => {
                                setCategoryMenuOpen(false);
                                if (cat === selectedCategory) return;
                                runEtalaseFadeTransition(() => {
                                  setSelectedCategory(cat);
                                  setCurrentPage(1);
                                });
                              }}
                              className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${active
                                ? 't-soft t-primary-text'
                                : 't-text opacity-85 hover:t-bg hover:opacity-100'
                                }`}
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${active ? 't-primary-bg text-white' : 'border t-border t-surface'
                                    }`}
                                >
                                  {active ? <Check className="h-2.5 w-2.5" /> : null}
                                </span>
                                <span className="truncate">{label}</span>
                              </span>
                              <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${active
                                  ? 't-primary-bg text-white'
                                  : 't-soft t-primary-text'
                                  }`}
                              >
                                {count}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>

                  {/* Search & Sort Controls */}
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end flex-1">
                    <div className="relative w-full sm:max-w-xs">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 t-primary-text opacity-60" />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari template atau layanan..."
                        className="w-full rounded-full border t-border t-surface py-2 pl-9 pr-4 text-xs t-text focus:border-[var(--theme-accent)] focus:outline-none"
                      />
                    </div>

                    <select
                      value={sortBy}
                      onChange={(e) => {
                        const nextSort = e.target.value as SortOption;
                        if (nextSort === sortBy) return;
                        runEtalaseFadeTransition(() => {
                          setSortBy(nextSort);
                          setCurrentPage(1);
                        });
                      }}
                      aria-label="Urutkan produk"
                      className="rounded-full border t-border t-surface px-4 py-2 text-xs font-semibold t-text focus:border-[var(--theme-accent)] focus:outline-none cursor-pointer"
                    >
                      <option value="default">Urutan Rekomendasi</option>
                      <option value="price-asc">Harga Termurah</option>
                      <option value="price-desc">Harga Termahal</option>
                      <option value="name">Nama (A–Z)</option>
                    </select>
                  </div>
                </div>
                </ScrollReveal>

                {filteredProducts.length > 0 ? (
                  <>
                    <div
                      className={`mt-7 grid grid-cols-1 gap-6 transition-all duration-300 ease-out md:grid-cols-2 lg:grid-cols-3 ${
                        etalaseFadingOut
                          ? `pointer-events-none opacity-0 blur-[6px] scale-[0.975] ${
                              etalaseAnimKey % 2 === 0 ? '-translate-x-6' : 'translate-x-6'
                            }`
                          : 'opacity-100 blur-0 translate-x-0 scale-100'
                      }`}
                    >
                      {paginatedProducts.map((product, idx) => {
                        const rowIdx = Math.floor(idx / 3);
                        const colIdx = idx % 3;
                        const rowMode = rowIdx % 3;
                        const revealDirection: RevealDirection =
                          rowMode === 0 ? 'blur-left' : rowMode === 1 ? 'blur-right' : 'blur';
                        const revealDelay =
                          rowMode === 1 ? (2 - colIdx) * 140 : colIdx * 140;

                        return (
                          <ScrollReveal
                            key={`${etalaseAnimKey}-${product.id}`}
                            direction={revealDirection}
                            delayMs={revealDelay}
                          >
                            <ProductCard
                              product={product}
                              defaultLynkUrl={lynkHref}
                              onInspect={handleInspectProduct}
                            />
                          </ScrollReveal>
                        );
                      })}
                    </div>

                    <ScrollReveal direction="blur">
                      <PaginationControls
                        currentPage={safePage}
                        totalItems={filteredProducts.length}
                        pageSize={STOREFRONT_PAGE_SIZE}
                        itemLabel="template"
                        onPageChange={handlePageChange}
                      />
                    </ScrollReveal>
                  </>
                ) : (
                  <div className="mt-8 rounded-3xl border border-dashed t-border t-soft p-8 text-center">
                    <p className="font-editorial text-lg font-bold t-text">
                      Produk yang dicari tidak ditemukan
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        runEtalaseFadeTransition(() => {
                          setSelectedCategory('Semua');
                          setSearchQuery('');
                          setSortBy('default');
                          setCurrentPage(1);
                        });
                      }}
                      className="mt-3 rounded-full t-primary-bg px-5 py-2 text-xs font-semibold text-white"
                    >
                      Tampilkan Semua
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="mt-8 rounded-3xl border t-border t-soft p-8 text-center sm:p-10">
                <h3 className="font-editorial text-xl font-bold t-text">
                  {settings.emptyStateTitle}
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm opacity-80">
                  {settings.emptyStateDescription}
                </p>
                <a
                  href={primaryContactHref}
                  target={primaryContactHref.startsWith('#') ? undefined : '_blank'}
                  rel={primaryContactHref.startsWith('#') ? undefined : 'noopener noreferrer'}
                  className="mt-5 inline-flex items-center gap-2 rounded-full t-primary-bg px-5 py-2.5 text-xs font-semibold text-white"
                >
                  <span>
                    {settings.emptyStateCta && !/lynk/i.test(settings.emptyStateCta)
                      ? settings.emptyStateCta
                      : 'Konsultasi Sekarang'}
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
          </div>
        </section>

        {/* 4. Tentang & Solusi — Simple High-Contrast Layout */}
        <section id="tentang" className="border-t t-border t-soft py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-5">
                <ScrollReveal direction="blur-left">
                  <span className="inline-block rounded-full border t-border t-surface px-3.5 py-1 text-xs font-bold uppercase tracking-wider t-primary-text">
                    {settings.aboutEyebrow}
                  </span>
                  <h2 className="mt-3 font-editorial text-3xl font-bold leading-snug tracking-tight t-text">
                    {settings.aboutTitle}
                  </h2>
                  <p className="mt-3.5 text-[15px] leading-[1.7] t-text opacity-80 sm:text-base">
                    {settings.aboutDescription}
                  </p>

                  <div className="cute-card mt-6 p-5">
                    <p className="text-xs font-bold uppercase tracking-wider t-accent-text">
                      Diskusi Kebutuhan Custom
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed t-text opacity-80">
                      Ceritakan kebutuhanmu langsung melalui kontak resmi kami di bawah ini:
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {whatsappHref ? (
                        <a
                          href={whatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2 text-xs font-semibold text-[#047857] hover:bg-[#D1FAE5]"
                        >
                          <WhatsAppIcon className="h-3.5 w-3.5" />
                          <span>{settings.whatsappLabel || 'WhatsApp'}</span>
                        </a>
                      ) : null}
                      {tiktokHref ? (
                        <a
                          href={tiktokHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full t-primary-bg px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
                        >
                          <TikTokIcon className="h-3.5 w-3.5" />
                          <span>{settings.aboutCtaText || settings.tiktokHandle || 'TikTok'}</span>
                        </a>
                      ) : null}
                      {instagramHref ? (
                        <a
                          href={instagramHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#FBCFE8] bg-[#FDF2F8] px-4 py-2 text-xs font-semibold text-[#BE185D] hover:bg-[#FCE7F3]"
                        >
                          <InstagramIcon className="h-3.5 w-3.5" />
                          <span>{settings.instagramHandle || 'Instagram'}</span>
                        </a>
                      ) : null}
                    </div>
                  </div>
                </ScrollReveal>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 gap-3.5">
                {visiblePainPoints.map((point, index) => (
                  <ScrollReveal
                    key={point.id}
                    direction={index % 2 === 0 ? 'blur-right' : 'right'}
                    delayMs={index * 130}
                  >
                    <div className="cute-card p-5">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md t-accent-bg font-formula text-[11px] font-bold text-white">
                          0{index + 1}
                        </span>
                        <h3 className="font-editorial text-lg font-bold t-text">{point.title}</h3>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed opacity-80">{point.description}</p>
                    </div>
                  </ScrollReveal>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 4b. Produk Partner Kolaborasi: Daysheet.id (Lazy chunk + Viewport fetch) */}
        <Suspense fallback={null}>
          <DaysheetCatalogSection />
        </Suspense>

        {/* 5. Kotak Masukan & Saran Pengunjung (Ketat 1 IP = 1 Masukan Anti-Spam) */}
        <section id="masukan" className="border-t t-border t-bg excel-grid-bg py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <ScrollReveal direction="blur">
              <div className="grid grid-cols-1 overflow-hidden rounded-2xl border t-border t-surface shadow-md lg:grid-cols-12">
                {/* Left Branded Editorial Panel */}
                <div className="flex flex-col justify-between t-gradient-btn p-7 text-white sm:p-9 lg:col-span-5">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-white/85">
                      <MessageSquarePlus className="h-3.5 w-3.5" />
                      <span>Masukan &amp; Saran</span>
                    </span>

                    <h2 className="mt-2.5 font-editorial text-2xl font-bold leading-snug text-white sm:text-3xl">
                      Punya ide atau masukan untuk kami?
                    </h2>

                    <p className="mt-3 text-sm leading-relaxed text-white/90">
                      Bantu kami menyempurnakan template spreadsheet dan website ini agar makin
                      sesuai dengan kebutuhan usahamu sehari-hari.
                    </p>

                    <ul className="mt-6 space-y-2.5 text-xs font-medium text-white/95">
                      <li className="flex items-center gap-2.5">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-white/90" />
                        <span>Usulan template Excel atau Google Sheets baru</span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-white/90" />
                        <span>Saran tampilan, alur checkout, &amp; kenyamanan web</span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-white/90" />
                        <span>Laporan apabila ada link demo yang bermasalah</span>
                      </li>
                    </ul>
                  </div>
                </div>

                {/* Right Interactive Form Panel */}
                <div className="flex flex-col justify-center t-surface p-7 sm:p-9 lg:col-span-7">
                  {feedbackSubmitted ? (
                    <div className="rounded-xl border border-[#99E2D8] bg-[#F0FDFA] p-6">
                      <div className="flex items-start gap-3.5">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0E8A7C] text-white">
                          <CheckCircle2 className="h-5 w-5" />
                        </span>
                        <div>
                          <h3 className="font-editorial text-lg font-bold text-slate-900">
                            {feedbackSuccess
                              ? 'Terima kasih, masukan Anda sudah terkirim!'
                              : 'Terima kasih, masukan Anda sudah kami terima.'}
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600">
                            Tim Excel Lovers akan meninjau saran Anda untuk pembaruan katalog dan
                            kenyamanan website berikutnya.
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitFeedback} className="space-y-5">
                      {/* Honeypot anti-bot field (hidden from human visitors) */}
                      <div className="hidden" aria-hidden="true">
                        <label htmlFor="fb-website">Website</label>
                        <input
                          id="fb-website"
                          name="website"
                          type="text"
                          tabIndex={-1}
                          autoComplete="off"
                          value={feedbackWebsite}
                          onChange={(e) => setFeedbackWebsite(e.target.value)}
                        />
                      </div>

                      <div>
                        <span className="block text-xs font-bold uppercase tracking-wide t-primary-text">
                          Topik Masukan
                        </span>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {STOREFRONT_CONFIG.feedbackTopics.map((topic) => {
                            const active = feedbackTopic === topic;
                            return (
                              <button
                                key={topic}
                                type="button"
                                onClick={() => setFeedbackTopic(topic)}
                                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                                  active
                                    ? 't-primary-bg border-transparent text-white shadow-2xs'
                                    : 't-border t-bg t-text opacity-80 hover:t-soft hover:opacity-100'
                                }`}
                              >
                                {topic}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="fb-name"
                          className="block text-xs font-bold uppercase tracking-wide t-primary-text"
                        >
                          Nama / Usaha (Opsional)
                        </label>
                        <input
                          id="fb-name"
                          type="text"
                          maxLength={60}
                          value={feedbackName}
                          onChange={(e) => setFeedbackName(e.target.value)}
                          placeholder="Contoh: Rina · Toko Kue Manis"
                          className="mt-1.5 w-full rounded-xl border t-input px-4 py-2.5 text-sm"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between">
                          <label
                            htmlFor="fb-message"
                            className="block text-xs font-bold uppercase tracking-wide t-primary-text"
                          >
                            Pesan Masukan *
                          </label>
                          <span
                            className={`text-[11px] font-semibold ${
                              feedbackMessage.trim().length > 0 &&
                              feedbackMessage.trim().length < 5
                                ? 'text-amber-600'
                                : 'opacity-60'
                            }`}
                          >
                            {feedbackMessage.length}/580
                          </span>
                        </div>
                        <textarea
                          id="fb-message"
                          required
                          minLength={5}
                          maxLength={570}
                          rows={4}
                          value={feedbackMessage}
                          onChange={(e) => setFeedbackMessage(e.target.value)}
                          placeholder="Tulis kebutuhan template, saran fitur, atau kritik membangun di sini..."
                          className="mt-1.5 w-full rounded-xl border t-input px-4 py-3 text-sm leading-relaxed"
                        />
                      </div>

                      {feedbackError ? (
                        <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                          {feedbackError}
                        </p>
                      ) : null}

                      <div className="flex flex-col gap-3 border-t t-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                        <span className="text-[11px] opacity-65">
                          Minimal 5 karakter · Terkirim langsung ke tim kami
                        </span>
                        <button
                          type="submit"
                          disabled={feedbackSubmitting}
                          className="cute-pill inline-flex items-center justify-center gap-2 rounded-xl t-gradient-btn px-6 py-3 text-xs font-semibold shadow-sm hover:opacity-95 disabled:opacity-60"
                        >
                          <Send className="h-3.5 w-3.5" />
                          <span>
                            {feedbackSubmitting ? 'Mengirim...' : 'Kirim Masukan Sekarang'}
                          </span>
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </ScrollReveal>
          </div>
        </section>
      </main>

      {/* 5. Footer — Ultra Clean & Uncrowded (No Redundant Stacking) */}
      <footer className="cv-auto border-t t-border t-surface">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <a
                href={SITE_BRAND.partnerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 transition-opacity hover:opacity-80"
                title={`Kunjungi ${SITE_BRAND.partnerName}`}
              >
                <DaySheetLogo size="md" />
              </a>
              <div>
                <p className="text-xs font-bold t-text">
                  Copyright &copy; {currentYear} by{' '}
                  <a
                    href={SITE_BRAND.partnerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#0E8A7C] hover:underline"
                  >
                    {SITE_BRAND.partnerName}
                  </a>
                </p>
              </div>
            </div>

            {/* Social Media & Contact Person Buttons (WA, TikTok, IG) */}
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              {whatsappHref ? (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3.5 py-1.5 text-[#047857] hover:bg-[#D1FAE5]"
                  title="WhatsApp"
                >
                  <WhatsAppIcon className="h-3.5 w-3.5" />
                  <span>{settings.whatsappLabel || 'WhatsApp'}</span>
                </a>
              ) : null}

              {tiktokHref ? (
                <a
                  href={tiktokHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border t-border t-soft px-3.5 py-1.5 t-primary-text hover:opacity-85"
                  title="TikTok"
                >
                  <TikTokIcon className="h-3.5 w-3.5" />
                  <span>{settings.tiktokHandle || 'TikTok'}</span>
                </a>
              ) : null}

              {instagramHref ? (
                <a
                  href={instagramHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#FBCFE8] bg-[#FDF2F8] px-3.5 py-1.5 text-[#BE185D] hover:bg-[#FCE7F3]"
                  title="Instagram"
                >
                  <InstagramIcon className="h-3.5 w-3.5" />
                  <span>{settings.instagramHandle || 'Instagram'}</span>
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </footer>

      {/* Product Detail & Photo Gallery Modal (lazy loaded when opened) */}
      {activeProduct ? (
        <Suspense fallback={null}>
          <ProductDetailModal
            product={activeProduct}
            defaultLynkUrl={lynkHref}
            onClose={handleCloseDetail}
            onOpenDemo={
              featuredHeroProducts.some((item) => item.id === activeProduct.id)
                ? handleOpenDemo
                : undefined
            }
          />
        </Suspense>
      ) : null}

      {/* Interactive Protected Spreadsheet Demo Modal (lazy loaded when opened) */}
      {demoProduct ? (
        <Suspense fallback={null}>
          <DemoModal
            product={demoProduct}
            defaultLynkUrl={lynkHref}
            onClose={handleCloseDemo}
          />
        </Suspense>
      ) : null}

      {/* Floating WhatsApp Chat Widget */}
      <FloatingWhatsApp
        whatsappUrl={settings.whatsappUrl}
        label={settings.whatsappLabel}
        greeting={settings.whatsappGreeting}
        brandName={settings.brandName}
        hidden={Boolean(activeProduct || demoProduct)}
      />
    </div>
  );
};
