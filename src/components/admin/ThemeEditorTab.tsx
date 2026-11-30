import React, { useEffect, useState } from 'react';
import {
  Check,
  Grid,
  Palette,
  RotateCcw,
  Sparkles,
  Type,
} from 'lucide-react';
import type { SiteSettings, ThemeSettings } from '../../types/site';
import { UnauthorizedError, updateSiteSettings } from '../../services/siteApi';
import {
  applyThemeToDocument,
  COLOR_PALETTES,
  DEFAULT_THEME,
  FONT_PRESETS,
  resolveTheme,
} from '../../utils/theme';

interface ThemeEditorTabProps {
  settings: SiteSettings;
  onRefresh: () => Promise<void>;
  onNotify: (message: string, type?: 'success' | 'error') => void;
  onAuthExpired: () => void;
}

export const ThemeEditorTab: React.FC<ThemeEditorTabProps> = ({
  settings,
  onRefresh,
  onNotify,
  onAuthExpired,
}) => {
  const [theme, setTheme] = useState<ThemeSettings>(() => resolveTheme(settings.theme));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setTheme(resolveTheme(settings.theme));
  }, [settings.theme]);

  // Apply live preview cleanly while adjusting settings
  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  const activeFont = FONT_PRESETS.find((f) => f.id === theme.fontPreset) || FONT_PRESETS[0];

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateSiteSettings({ theme });
      await onRefresh();
      onNotify('Pengaturan font, warna garis, dan tema berhasil diterapkan ke website & panel admin!');
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        onAuthExpired();
        return;
      }
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan tema', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setTheme(DEFAULT_THEME);
    onNotify('Pratinjau dikembalikan ke tema bawaan. Klik Simpan untuk menerapkan.');
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col gap-3 rounded-3xl border t-border t-soft p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider t-accent-text">
            <Sparkles className="h-3.5 w-3.5" />
            Kustomisasi Tampilan Website &amp; Panel Admin
          </span>
          <p className="mt-1 text-xs sm:text-sm t-text opacity-85">
            Ganti gaya font, warna garis/border, warna tombol, dan palet warna — langsung diterapkan ke halaman publik &amp; panel admin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-full border t-border t-surface px-4 py-2.5 text-xs font-semibold t-text hover:t-soft"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Bawaan</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-2 rounded-full t-primary-bg px-6 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-md transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            <Check className="h-4 w-4" />
            <span>{saving ? 'Menyimpan...' : 'Simpan Tampilan'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left Controls */}
        <div className="lg:col-span-7 space-y-6">
          {/* 1. Font Selector */}
          <section className="rounded-3xl border t-border t-surface p-6 soft-plum-shadow">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl t-soft t-primary-text border t-border">
                <Type className="h-4 w-4" />
              </span>
              <div>
                <h3 className="font-editorial text-lg font-bold t-text">
                  1. Pilihan Gaya Font Website &amp; Admin
                </h3>
                <p className="text-xs opacity-65">
                  Berlaku untuk seluruh judul dan isi teks di halaman publik maupun panel admin.
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {FONT_PRESETS.map((preset) => {
                const active = theme.fontPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setTheme({ ...theme, fontPreset: preset.id })}
                    className={`rounded-2xl border p-4 text-left transition-all ${
                      active
                        ? 'border-[var(--theme-accent)] t-soft ring-2 ring-[var(--theme-border)]'
                        : 't-border t-bg hover:border-[var(--theme-accent)]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-base font-bold t-text"
                        style={{ fontFamily: preset.headingFont }}
                      >
                        {preset.label}
                      </span>
                      {active ? (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full t-accent-bg text-white">
                          <Check className="h-3 w-3" />
                        </span>
                      ) : null}
                    </div>
                    <p
                      className="mt-1 text-xs opacity-70"
                      style={{ fontFamily: preset.bodyFont }}
                    >
                      {preset.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Color Palettes + Custom Line/Border Color Pickers */}
          <section className="rounded-3xl border t-border t-surface p-6 soft-plum-shadow">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl t-soft t-primary-text border t-border">
                <Palette className="h-4 w-4" />
              </span>
              <div>
                <h3 className="font-editorial text-lg font-bold t-text">
                  2. Palet Warna &amp; Warna Garis (Border / Grid)
                </h3>
                <p className="text-xs opacity-65">
                  Pilih palet cepat atau sesuaikan warna garis, tombol, aksen, dan latar sesukamu.
                </p>
              </div>
            </div>

            {/* Quick Palette Presets */}
            <div className="mt-4">
              <span className="block text-[11px] font-bold uppercase tracking-wider t-primary-text mb-2">
                Palet Cepat
              </span>
              <div className="flex flex-wrap gap-2">
                {COLOR_PALETTES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setTheme((prev) => ({ ...prev, ...p.theme }))}
                    className="inline-flex items-center gap-2 rounded-full border t-border t-bg px-3.5 py-1.5 text-xs font-semibold t-text hover:t-soft"
                  >
                    <span className="flex -space-x-1">
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-white"
                        style={{ backgroundColor: p.theme.primaryColor }}
                      />
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-white"
                        style={{ backgroundColor: p.theme.accentColor }}
                      />
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-white"
                        style={{ backgroundColor: p.theme.borderColor }}
                      />
                    </span>
                    <span>{p.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Individual Color Pickers */}
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                { key: 'borderColor', label: 'Warna Garis & Border' },
                { key: 'primaryColor', label: 'Warna Utama & Tombol' },
                { key: 'accentColor', label: 'Warna Aksen & Sorotan' },
                { key: 'backgroundColor', label: 'Warna Latar Halaman' },
                { key: 'textColor', label: 'Warna Teks Utama' },
              ].map((item) => {
                const k = item.key as keyof Pick<
                  ThemeSettings,
                  'borderColor' | 'primaryColor' | 'accentColor' | 'backgroundColor' | 'textColor'
                >;
                return (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-3 rounded-2xl border t-border t-bg px-3.5 py-2.5 cursor-pointer"
                  >
                    <div>
                      <span className="block text-xs font-bold t-text">{item.label}</span>
                      <span className="font-formula text-[11px] uppercase opacity-60">
                        {theme[k]}
                      </span>
                    </div>
                    <input
                      type="color"
                      value={theme[k]}
                      onChange={(e) => setTheme({ ...theme, [k]: e.target.value })}
                      className="h-8 w-11 cursor-pointer rounded-lg border t-border bg-white p-0.5"
                    />
                  </label>
                );
              })}

              {/* Grid Lines Toggle */}
              <label className="flex items-center justify-between gap-3 rounded-2xl border t-border t-bg px-3.5 py-2.5 cursor-pointer">
                <div className="flex items-center gap-2">
                  <Grid className="h-4 w-4 t-primary-text" />
                  <span className="text-xs font-bold t-text">Garis Grid Latar</span>
                </div>
                <input
                  type="checkbox"
                  checked={theme.showGridLines}
                  onChange={(e) => setTheme({ ...theme, showGridLines: e.target.checked })}
                  className="h-4 w-4 accent-[var(--theme-primary)] rounded"
                />
              </label>
            </div>
          </section>
        </div>

        {/* Right Live Preview Card */}
        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <div
            className={`rounded-3xl border p-5 sm:p-6 shadow-md transition-colors ${
              theme.showGridLines ? 'excel-grid-bg' : ''
            }`}
            style={{
              backgroundColor: theme.backgroundColor,
              borderColor: theme.borderColor,
              color: theme.textColor,
              fontFamily: activeFont.bodyFont,
            }}
          >
            <span
              className="inline-block rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-wider"
              style={{
                borderColor: theme.borderColor,
                color: theme.primaryColor,
                backgroundColor: '#FFFFFF',
              }}
            >
              Pratinjau Langsung
            </span>

            <h4
              className="mt-4 text-2xl font-bold leading-snug"
              style={{ fontFamily: activeFont.headingFont, color: theme.textColor }}
            >
              {settings.heroTitlePrefix}{' '}
              <span className="italic" style={{ color: theme.accentColor }}>
                {settings.heroTitleItalic}
              </span>
            </h4>

            <p className="mt-2 text-xs leading-relaxed opacity-85">
              Begini tampilan font, garis pembatas, kartu, dan tombol di halaman publik setelah disimpan.
            </p>

            {/* Sample Mini Card */}
            <div
              className="mt-4 rounded-2xl border bg-white p-4"
              style={{ borderColor: theme.borderColor }}
            >
              <div className="flex items-center justify-between border-b pb-2" style={{ borderColor: theme.borderColor }}>
                <span className="text-xs font-bold" style={{ color: theme.primaryColor }}>
                  Kartu Contoh
                </span>
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-semibold text-white"
                  style={{ backgroundColor: theme.accentColor }}
                >
                  Populer
                </span>
              </div>
              <p
                className="mt-2.5 text-sm font-bold"
                style={{ fontFamily: activeFont.headingFont, color: theme.textColor }}
              >
                Template Rekap Kas Harian
              </p>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-sm font-bold" style={{ color: theme.accentColor }}>
                  Rp 25.000
                </span>
                <span
                  className="rounded-full px-3.5 py-1.5 text-[11px] font-semibold text-white"
                  style={{ backgroundColor: theme.primaryColor }}
                >
                  Beli
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
