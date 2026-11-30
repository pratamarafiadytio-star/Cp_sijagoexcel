import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  FileSpreadsheet,
  Globe,
  MessageCircle,
  Search,
  ShoppingBag,
  Sparkles,
  Tag,
} from 'lucide-react';
import type { Product, PublicSitePayload } from '../types/site';
import { SpreadsheetIllustration } from '../components/SpreadsheetIllustration';
import { ProductCard } from '../components/ProductCard';
import { FloatingWhatsApp } from '../components/FloatingWhatsApp';
import { ScrollReveal } from '../components/ScrollReveal';
import { DaySheetLogo } from '../components/DaySheetLogo';
import { ExcelLoversLogo } from '../components/ExcelLoversLogo';
import { InstagramIcon, TikTokIcon, WhatsAppIcon } from '../components/SocialIcons';
import { PaginationControls, paginateItems } from '../components/PaginationControls';
import {
  normalizeExternalUrl,
  resolveWhatsAppUrl,
  trackAnalyticsEvent,
} from '../services/siteApi';

const ProductDetailModal = lazy(() =>
  import('../components/ProductDetailModal').then((mod) => ({ default: mod.ProductDetailModal })),
);
const DemoModal = lazy(() =>
  import('../components/DemoModal').then((mod) => ({ default: mod.DemoModal })),
);

interface HomePageProps {
  data: PublicSitePayload;
}

type SortOption = 'default' | 'price-asc' | 'price-desc' | 'name';

const STOREFRONT_PAGE_SIZE = 9;

export const HomePage: React.FC<HomePageProps> = ({ data }) => {
  const { settings, painPoints, products } = data;
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const categoryMenuRef = useRef<HTMLDivElement | null>(null);
  const etalaseSectionRef = useRef<HTMLElement | null>(null);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [demoProduct, setDemoProduct] = useState<Product | null>(null);

  useEffect(() => {
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      const idleId = win.requestIdleCallback(() => {
        void trackAnalyticsEvent('web_view');
      }, { timeout: 1500 });
      return () => win.cancelIdleCallback?.(idleId);
    }
    const timer = window.setTimeout(() => {
      void trackAnalyticsEvent('web_view');
    }, 800);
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

  const visiblePainPoints = useMemo(
    () => painPoints.filter((item) => item.isVisible !== false),
    [painPoints],
  );

  const visibleProducts = useMemo(
    () => products.filter((item) => item.isVisible !== false),
    [products],
  );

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
    return list;
  }, [visibleProducts, selectedCategory, searchQuery, sortBy]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, searchQuery, sortBy]);

  const { safePage, pageItems: paginatedProducts } = useMemo(
    () => paginateItems(filteredProducts, currentPage, STOREFRONT_PAGE_SIZE),
    [filteredProducts, currentPage],
  );

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    etalaseSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
      <header className="sticky top-0 z-40 border-b t-border t-surface-glass backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Excel Lovers Logo (tidak ngelink) */}
            <ExcelLoversLogo className="h-6 sm:h-7" />

            <span className="text-xs font-bold t-accent-text select-none">×</span>

            {/* Hanya logo & tulisan Daysheet. yang ngelink ke daysheet.id */}
            <a
              href="https://daysheet.id"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center transition-opacity hover:opacity-80"
              title="Kunjungi Daysheet.id"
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
        {/* 1. Hero Section */}
        <section className="relative overflow-hidden t-bg excel-grid-bg">
          {/* Soft pastel ambient blobs (cute & eye-catching yet subtle) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full opacity-45 blur-3xl"
            style={{ backgroundColor: 'var(--theme-soft)' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 right-0 h-96 w-96 rounded-full opacity-25 blur-3xl"
            style={{ backgroundColor: 'var(--theme-border)' }}
          />

          <div className="relative mx-auto max-w-6xl px-4 pt-12 pb-16 sm:px-6 sm:pt-16 sm:pb-24">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
              <div className="lg:col-span-6">
                {settings.heroBadge ? (
                  <span className="animate-fade-up mb-4 inline-flex items-center gap-1.5 rounded-full border t-border t-surface px-3.5 py-1.5 text-xs font-bold t-primary-text shadow-2xs">
                    <Sparkles className="h-3.5 w-3.5 t-accent-text" />
                    <span>{settings.heroBadge}</span>
                  </span>
                ) : null}

                <h1
                  className="animate-fade-up font-editorial text-4xl font-bold tracking-tight t-text sm:text-5xl lg:text-[3.5rem] lg:leading-[1.1]"
                  style={{ animationDelay: '60ms' }}
                >
                  {settings.heroTitlePrefix}{' '}
                  <span className="italic font-semibold t-accent-text">
                    {settings.heroTitleItalic}
                  </span>
                </h1>

                <p
                  className="animate-fade-up mt-5 max-w-xl text-[15px] leading-[1.7] t-text opacity-80 sm:text-[17px]"
                  style={{ animationDelay: '140ms' }}
                >
                  {settings.heroDescription}
                </p>

                <div
                  className="animate-fade-up mt-7 flex flex-wrap items-center gap-3"
                  style={{ animationDelay: '220ms' }}
                >
                  <a
                    href="#etalase"
                    className="cute-pill inline-flex items-center gap-2 rounded-full t-gradient-btn px-6 py-3.5 text-sm font-semibold shadow-md hover:-translate-y-0.5 hover:opacity-95"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    <span>{settings.heroPrimaryCta}</span>
                    <ArrowRight className="h-4 w-4" />
                  </a>

                  <a
                    href={tiktokHref || primaryContactHref}
                    target={(tiktokHref || primaryContactHref).startsWith('#') ? undefined : '_blank'}
                    rel={(tiktokHref || primaryContactHref).startsWith('#') ? undefined : 'noopener noreferrer'}
                    className="cute-pill inline-flex items-center gap-2 rounded-full border t-border t-surface px-6 py-3.5 text-sm font-semibold t-primary-text shadow-2xs hover:-translate-y-0.5"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>{settings.heroSecondaryCta}</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                </div>

                {/* Compact 3-Item Executive Highlights */}
                <div
                  className="animate-fade-up mt-9 grid grid-cols-3 gap-3 sm:max-w-lg"
                  style={{ animationDelay: '300ms' }}
                >
                  <div className="cute-card px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <Award className="h-4 w-4 t-accent-text shrink-0" />
                      <span className="font-editorial text-lg font-bold t-primary-text">
                        {projectsLabel}
                      </span>
                    </div>
                    <span className="mt-0.5 block text-xs font-medium t-text opacity-70">
                      Project Selesai
                    </span>
                  </div>

                  <div className="cute-card px-4 py-3">
                    <span className="block font-editorial text-base font-bold t-primary-text">
                      Olah Data
                    </span>
                    <span className="mt-0.5 block text-xs font-medium t-text opacity-70">
                      Excel &amp; Sheets
                    </span>
                  </div>

                  <div className="cute-card px-4 py-3">
                    <span className="block font-editorial text-base font-bold text-[#0E8A7C]">
                      Website
                    </span>
                    <span className="mt-0.5 block text-xs font-medium t-text opacity-70">
                      Profil &amp; Sistem
                    </span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 animate-fade-up" style={{ animationDelay: '160ms' }}>
                <SpreadsheetIllustration
                  metricLabel={settings.heroMetricLabel}
                  metricValue={settings.heroMetricValue}
                  metricGrowth={settings.heroMetricGrowth}
                  heroVideoUrl={settings.heroVideoUrl}
                />
              </div>
            </div>
          </div>
        </section>

        {/* 2. Layanan Utama — Simple & Crisp 2-Card Row */}
        <section id="layanan" className="cv-auto border-y t-border t-soft py-12 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <ScrollReveal>
              <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider t-accent-text">
                    <Sparkles className="h-3.5 w-3.5" />
                    {projectsLabel} Project Selesai
                  </span>
                  <h2 className="mt-1 font-editorial text-2xl font-bold t-text sm:text-3xl">
                    Pengolahan Data &amp; Jasa Pembuatan Website
                  </h2>
                </div>
              </div>
            </ScrollReveal>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
              <ScrollReveal delayMs={60}>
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

              <ScrollReveal delayMs={130}>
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
        <section id="etalase" ref={etalaseSectionRef} className="cv-auto t-surface py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <ScrollReveal>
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
                <div className="relative z-20 mt-7 flex flex-col gap-2.5 rounded-3xl border t-border t-bg p-3 sm:flex-row sm:items-center sm:justify-between shadow-2xs">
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
                          className={`h-3.5 w-3.5 t-primary-text transition-transform duration-200 ${
                            categoryMenuOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </span>
                    </button>

                    {categoryMenuOpen ? (
                      <div
                        role="listbox"
                        aria-label="Pilih kategori template"
                        className="cute-card absolute left-0 right-0 z-30 mt-2 max-h-72 overflow-y-auto p-1.5 backdrop-blur-md sm:w-72"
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
                                setSelectedCategory(cat);
                                setCategoryMenuOpen(false);
                              }}
                              className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                                active
                                  ? 't-soft t-primary-text'
                                  : 't-text opacity-85 hover:t-bg hover:opacity-100'
                              }`}
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                                    active ? 't-primary-bg text-white' : 'border t-border t-surface'
                                  }`}
                                >
                                  {active ? <Check className="h-2.5 w-2.5" /> : null}
                                </span>
                                <span className="truncate">{label}</span>
                              </span>
                              <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  active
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
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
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

                {filteredProducts.length > 0 ? (
                  <>
                    <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                      {paginatedProducts.map((product, idx) => (
                        <ScrollReveal key={product.id} delayMs={Math.min(idx * 55, 220)}>
                          <ProductCard
                            product={product}
                            defaultLynkUrl={lynkHref}
                            onInspect={handleInspectProduct}
                            onOpenDemo={handleOpenDemo}
                          />
                        </ScrollReveal>
                      ))}
                    </div>

                    <PaginationControls
                      currentPage={safePage}
                      totalItems={filteredProducts.length}
                      pageSize={STOREFRONT_PAGE_SIZE}
                      itemLabel="template"
                      onPageChange={handlePageChange}
                    />
                  </>
                ) : (
                  <div className="mt-8 rounded-3xl border border-dashed t-border t-soft p-8 text-center">
                    <p className="font-editorial text-lg font-bold t-text">
                      Produk yang dicari tidak ditemukan
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory('Semua');
                        setSearchQuery('');
                        setSortBy('default');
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
        <section id="tentang" className="cv-auto border-t t-border t-soft py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-5">
                <ScrollReveal>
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
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold uppercase tracking-wider t-accent-text">
                        Diskusi Kebutuhan Custom
                      </p>
                      <span className="flex items-center gap-1" aria-hidden="true">
                        <span className="h-2 w-2 rounded-full bg-[var(--theme-primary)] opacity-50" />
                        <span className="h-2 w-2 rounded-full bg-[var(--theme-accent)] opacity-75" />
                        <span className="h-2 w-2 rounded-full bg-emerald-400/80" />
                      </span>
                    </div>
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
                  <ScrollReveal key={point.id} delayMs={index * 70}>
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
      </main>

      {/* 5. Footer — Ultra Clean & Uncrowded (No Redundant Stacking) */}
      <footer className="cv-auto border-t t-border t-surface">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <a
                href="https://daysheet.id"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 transition-opacity hover:opacity-80"
                title="Kunjungi Daysheet.id"
              >
                <DaySheetLogo size="md" />
              </a>
              <div>
                <p className="text-xs font-bold t-text">
                  Copyright &copy; {currentYear} by{' '}
                  <a
                    href="https://daysheet.id"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#0E8A7C] hover:underline"
                  >
                    Daysheet.id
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
            onOpenDemo={handleOpenDemo}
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
