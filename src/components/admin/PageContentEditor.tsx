import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ExternalLink,
  Layout,
  Link as LinkIcon,
  Loader2,
  MessageCircle,
  MessageSquareHeart,
  Plus,
  Save,
  ShoppingBag,
  Sparkles,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import type { PainPoint, SiteSettings } from '../../types/site';
import {
  resolveWhatsAppUrl,
  UnauthorizedError,
  updatePainPoints,
  updateSiteSettings,
  uploadProductImages,
} from '../../services/siteApi';
import { InstagramIcon, TikTokIcon, WhatsAppIcon } from '../SocialIcons';

interface PageContentEditorProps {
  settings: SiteSettings;
  painPoints: PainPoint[];
  onRefresh: () => Promise<void>;
  onNotify: (message: string, type?: 'success' | 'error') => void;
  onAuthExpired: () => void;
}

type ContentSection = 'hero' | 'showcase' | 'about' | 'contact' | 'brand';

export const PageContentEditor: React.FC<PageContentEditorProps> = ({
  settings,
  painPoints,
  onRefresh,
  onNotify,
  onAuthExpired,
}) => {
  const [form, setForm] = useState<SiteSettings>(settings);
  const [points, setPoints] = useState<PainPoint[]>(painPoints);
  const [activeSection, setActiveSection] = useState<ContentSection>('hero');
  const [saving, setSaving] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const videoInputRef = useRef<HTMLInputElement | null>(null);

  // Sync local editor state when backend data refreshes (e.g. after import or reset)
  useEffect(() => {
    setForm(settings);
  }, [settings]);

  useEffect(() => {
    setPoints(painPoints);
  }, [painPoints]);

  const handleAddPainPoint = () => {
    setPoints((prev) => [
      ...prev,
      {
        id: `pp-${Date.now()}`,
        title: 'Kendala spreadsheet baru',
        description: 'Jelaskan kendala harian yang sering dialami dan bagaimana solusinya.',
        formulaHint: '=RAPI()',
        isVisible: true,
        sortOrder: prev.length + 1,
      },
    ]);
  };

  const handleUpdatePoint = (id: string, patch: Partial<PainPoint>) => {
    setPoints((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const handleRemovePoint = (id: string) => {
    setPoints((prev) => prev.filter((p) => p.id !== id));
  };

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateSiteSettings(form);
      await updatePainPoints(points);
      await onRefresh();
      onNotify('Semua perubahan konten halaman publik berhasil disimpan!');
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        onAuthExpired();
        return;
      }
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan perubahan halaman', 'error');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'mt-1.5 w-full rounded-2xl border t-input px-4 py-2.5 text-sm';

  const sections: Array<{ id: ContentSection; label: string; icon: React.ReactNode }> = [
    { id: 'hero', label: '✨ Pembuka (Hero)', icon: <Layout className="h-3.5 w-3.5" /> },
    { id: 'showcase', label: '🛍️ Etalase & Katalog', icon: <ShoppingBag className="h-3.5 w-3.5" /> },
    { id: 'about', label: '💡 Tentang & Kendala', icon: <MessageSquareHeart className="h-3.5 w-3.5" /> },
    { id: 'contact', label: '💬 Kontak & CP (WA, TikTok, IG)', icon: <MessageCircle className="h-3.5 w-3.5" /> },
    { id: 'brand', label: '🏷️ Identitas Brand & Default', icon: <LinkIcon className="h-3.5 w-3.5" /> },
  ];

  return (
    <form onSubmit={handleSaveAll} className="space-y-6">
      {/* Sticky Top Action Bar */}
      <div className="cute-card flex flex-col gap-3 t-soft p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider t-accent-text">
            <Sparkles className="h-3.5 w-3.5" />
            ✍️ Editor Konten &amp; Kontak Halaman Publik
          </span>
          <p className="mt-1 text-xs sm:text-sm t-text opacity-85">
            Atur seluruh teks landing page, daftar kendala, nomor WhatsApp mengambang, TikTok, dan
            Instagram — lalu klik <strong>Simpan Perubahan</strong>.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="cute-pill inline-flex shrink-0 items-center justify-center gap-2 rounded-full t-gradient-btn px-6 py-3 text-xs sm:text-sm font-semibold shadow-md hover:opacity-95 disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
        </button>
      </div>

      {/* Section Switcher Pills */}
      <div className="flex flex-wrap gap-2">
        {sections.map((sec) => (
          <button
            key={sec.id}
            type="button"
            onClick={() => setActiveSection(sec.id)}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all ${
              activeSection === sec.id
                ? 't-primary-bg text-white shadow-sm'
                : 'border t-border t-surface t-text opacity-80 hover:t-soft hover:opacity-100'
            }`}
          >
            {sec.icon}
            <span>{sec.label}</span>
          </button>
        ))}
      </div>

      {/* 1. Bagian Pembuka (Hero) */}
      {activeSection === 'hero' ? (
        <section className="rounded-3xl border t-border t-surface p-6 sm:p-8 soft-plum-shadow">
          <h3 className="font-editorial text-xl font-bold t-text">
            Bagian Pembuka (Hero) &amp; Ilustrasi Angka
          </h3>
          <p className="mt-1 text-xs opacity-70">
            Bagian pertama yang dilihat pengunjung saat membuka halaman utama.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                Label Kecil di Atas Judul
              </label>
              <input
                type="text"
                value={form.heroBadge}
                onChange={(e) => setForm({ ...form, heroBadge: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                Judul Pembuka (Tegak)
              </label>
              <input
                type="text"
                value={form.heroTitlePrefix}
                onChange={(e) => setForm({ ...form, heroTitlePrefix: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                Aksen Judul (Miring)
              </label>
              <input
                type="text"
                value={form.heroTitleItalic}
                onChange={(e) => setForm({ ...form, heroTitleItalic: e.target.value })}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                Deskripsi Pembuka
              </label>
              <textarea
                rows={3}
                value={form.heroDescription}
                onChange={(e) => setForm({ ...form, heroDescription: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                Tombol Utama (Ke Etalase)
              </label>
              <input
                type="text"
                value={form.heroPrimaryCta}
                onChange={(e) => setForm({ ...form, heroPrimaryCta: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                Tombol Kedua (Konsultasi)
              </label>
              <input
                type="text"
                value={form.heroSecondaryCta}
                onChange={(e) => setForm({ ...form, heroSecondaryCta: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                Jumlah Project Selesai (Hero)
              </label>
              <input
                type="text"
                value={form.projectsCountLabel || '150+'}
                onChange={(e) => setForm({ ...form, projectsCountLabel: e.target.value })}
                placeholder="150+"
                className={inputClass}
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                Label Grafik Ilustrasi
              </label>
              <input
                type="text"
                value={form.heroMetricLabel}
                onChange={(e) => setForm({ ...form, heroMetricLabel: e.target.value })}
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                  Nominal Ilustrasi
                </label>
                <input
                  type="text"
                  value={form.heroMetricValue}
                  onChange={(e) => setForm({ ...form, heroMetricValue: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                  Persentase
                </label>
                <input
                  type="text"
                  value={form.heroMetricGrowth}
                  onChange={(e) => setForm({ ...form, heroMetricGrowth: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                  Video Layar Laptop (MP4 / WebM — Opsional)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    ref={videoInputRef}
                    type="file"
                    accept="video/mp4,video/webm"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setUploadingVideo(true);
                      try {
                        const [url] = await uploadProductImages([file]);
                        if (url) {
                          setForm((prev) => ({ ...prev, heroVideoUrl: url }));
                          onNotify('Video laptop berhasil diunggah. Klik Simpan Perubahan untuk menerapkan.');
                        }
                      } catch (err) {
                        onNotify(err instanceof Error ? err.message : 'Gagal mengunggah video', 'error');
                      } finally {
                        setUploadingVideo(false);
                        if (videoInputRef.current) videoInputRef.current.value = '';
                      }
                    }}
                  />
                  <button
                    type="button"
                    disabled={uploadingVideo}
                    onClick={() => videoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-full border t-border t-soft px-3 py-1 text-[11px] font-semibold t-primary-text hover:opacity-85"
                  >
                    {uploadingVideo ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Upload className="h-3 w-3" />
                    )}
                    <span>{uploadingVideo ? 'Mengunggah...' : 'Upload Video MP4/WebM'}</span>
                  </button>
                  {form.heroVideoUrl ? (
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, heroVideoUrl: '' }))}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:underline"
                    >
                      <Trash2 className="h-3 w-3" />
                      Pakai Animasi Bawaan
                    </button>
                  ) : null}
                </div>
              </div>
              <div className="relative mt-1.5">
                <Video className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 t-primary-text opacity-60" />
                <input
                  type="text"
                  value={form.heroVideoUrl || ''}
                  onChange={(e) => setForm({ ...form, heroVideoUrl: e.target.value })}
                  placeholder="Kosongkan untuk pakai animasi motion bawaan yang halus, atau tempel/upload MP4."
                  className="mt-0 w-full rounded-2xl border t-input py-2.5 pl-10 pr-4 text-sm"
                />
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* 2. Bagian Etalase */}
      {activeSection === 'showcase' ? (
        <section className="rounded-3xl border t-border t-surface p-6 sm:p-8 soft-plum-shadow">
          <h3 className="font-editorial text-xl font-bold t-text">
            Teks Bagian Etalase &amp; Saat Katalog Kosong
          </h3>
          <p className="mt-1 text-xs opacity-70">
            Atur judul dan keterangan bagian etalase produk di halaman publik.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                Label Etalase
              </label>
              <input
                type="text"
                value={form.showcaseEyebrow}
                onChange={(e) => setForm({ ...form, showcaseEyebrow: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                Judul Etalase
              </label>
              <input
                type="text"
                value={form.showcaseTitle}
                onChange={(e) => setForm({ ...form, showcaseTitle: e.target.value })}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                Deskripsi Etalase
              </label>
              <textarea
                rows={2}
                value={form.showcaseDescription}
                onChange={(e) => setForm({ ...form, showcaseDescription: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                Judul Saat Katalog Kosong
              </label>
              <input
                type="text"
                value={form.emptyStateTitle}
                onChange={(e) => setForm({ ...form, emptyStateTitle: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                Tombol Saat Katalog Kosong
              </label>
              <input
                type="text"
                value={form.emptyStateCta}
                onChange={(e) => setForm({ ...form, emptyStateCta: e.target.value })}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                Pesan Saat Katalog Kosong
              </label>
              <textarea
                rows={2}
                value={form.emptyStateDescription}
                onChange={(e) => setForm({ ...form, emptyStateDescription: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
        </section>
      ) : null}

      {/* 3. Bagian Tentang & Kendala */}
      {activeSection === 'about' ? (
        <section className="rounded-3xl border t-border t-surface p-6 sm:p-8 soft-plum-shadow">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-editorial text-xl font-bold t-text">
                Bagian Tentang &amp; Daftar Kendala yang Dibantu
              </h3>
              <p className="mt-1 text-xs opacity-70">
                Edit cerita pengenalan serta kartu kendala spreadsheet yang ditampilkan.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddPainPoint}
              className="inline-flex items-center gap-1.5 rounded-full border t-border t-soft px-4 py-2 text-xs font-semibold t-primary-text hover:opacity-85"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Kendala
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                Label Bagian
              </label>
              <input
                type="text"
                value={form.aboutEyebrow}
                onChange={(e) => setForm({ ...form, aboutEyebrow: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                Teks Tombol Konsultasi
              </label>
              <input
                type="text"
                value={form.aboutCtaText}
                onChange={(e) => setForm({ ...form, aboutCtaText: e.target.value })}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                Judul Bagian Tentang
              </label>
              <input
                type="text"
                value={form.aboutTitle}
                onChange={(e) => setForm({ ...form, aboutTitle: e.target.value })}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                Deskripsi Bagian Tentang
              </label>
              <textarea
                rows={3}
                value={form.aboutDescription}
                onChange={(e) => setForm({ ...form, aboutDescription: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                Judul Layanan 01 (Spreadsheet)
              </label>
              <input
                type="text"
                value={form.serviceSpreadsheetTitle || ''}
                onChange={(e) => setForm({ ...form, serviceSpreadsheetTitle: e.target.value })}
                placeholder="Template & Solusi Spreadsheet"
                className={inputClass}
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                Judul Layanan 02 (Website)
              </label>
              <input
                type="text"
                value={form.serviceWebsiteTitle || ''}
                onChange={(e) => setForm({ ...form, serviceWebsiteTitle: e.target.value })}
                placeholder="Jasa Pembuatan Website"
                className={inputClass}
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                Deskripsi Layanan 01
              </label>
              <textarea
                rows={2}
                value={form.serviceSpreadsheetDesc || ''}
                onChange={(e) => setForm({ ...form, serviceSpreadsheetDesc: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                Deskripsi Layanan 02
              </label>
              <textarea
                rows={2}
                value={form.serviceWebsiteDesc || ''}
                onChange={(e) => setForm({ ...form, serviceWebsiteDesc: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div className="mt-6 space-y-3.5">
            {points.map((point, idx) => (
              <div
                key={point.id}
                className="rounded-2xl border t-border t-bg p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold t-primary-text">Kendala #{idx + 1}</span>
                  <div className="flex items-center gap-3">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium t-text">
                      <input
                        type="checkbox"
                        checked={point.isVisible}
                        onChange={(e) =>
                          handleUpdatePoint(point.id, { isVisible: e.target.checked })
                        }
                        className="accent-[var(--theme-primary)]"
                      />
                      Tampil
                    </label>
                    <button
                      type="button"
                      onClick={() => handleRemovePoint(point.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Hapus
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-3">
                  <div>
                    <input
                      type="text"
                      value={point.title}
                      onChange={(e) => handleUpdatePoint(point.id, { title: e.target.value })}
                      placeholder="Judul kendala"
                      className="w-full rounded-xl border t-input px-3.5 py-2 text-sm font-semibold"
                    />
                  </div>
                  <div>
                    <textarea
                      rows={2}
                      value={point.description}
                      onChange={(e) => handleUpdatePoint(point.id, { description: e.target.value })}
                      placeholder="Deskripsi solusi singkat"
                      className="w-full rounded-xl border t-input px-3.5 py-2 text-xs"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* 4. Semua Pengaturan CP (WhatsApp, TikTok, Instagram) */}
      {activeSection === 'contact' ? (
        <div className="space-y-6">
          {/* WhatsApp CP + Widget Mengambang */}
          <section className="rounded-3xl border border-[#A7F3D0] bg-white p-6 sm:p-8 soft-plum-shadow">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-[#047857]">
                  <WhatsAppIcon className="h-3.5 w-3.5" />
                  CP 1 • WhatsApp &amp; Widget Mengambang
                </span>
                <h3 className="mt-2 font-editorial text-xl font-bold t-text">
                  Nomor WhatsApp &amp; Kata-Kata Awal
                </h3>
                <p className="mt-1 text-xs opacity-75">
                  Nomor ini dipakai pada widget WhatsApp mengambang di pojok kanan bawah, bagian Tentang, dan footer. Kosongkan nomor jika ingin menyembunyikan.
                </p>
              </div>

              {resolveWhatsAppUrl(form.whatsappUrl, form.whatsappGreeting) ? (
                <a
                  href={resolveWhatsAppUrl(form.whatsappUrl, form.whatsappGreeting)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#128C7E] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#0E7468]"
                >
                  <WhatsAppIcon className="h-3.5 w-3.5" />
                  <span>Tes Chat WA</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              ) : null}
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7 space-y-4">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wide text-[#065F46]">
                    Nomor / Link WhatsApp
                  </label>
                  <input
                    type="text"
                    value={form.whatsappUrl || ''}
                    onChange={(e) => setForm({ ...form, whatsappUrl: e.target.value })}
                    placeholder="Contoh: 081234567890 atau 6281234567890"
                    className="mt-1.5 w-full rounded-2xl border border-[#A7F3D0] bg-[#F0FDF4]/60 px-4 py-2.5 text-sm t-text focus:border-[#128C7E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#A7F3D0]"
                  />
                  {resolveWhatsAppUrl(form.whatsappUrl) ? (
                    <p className="mt-1.5 truncate text-[11px] font-medium text-[#047857]">
                      Link aktif: <span className="font-mono">{resolveWhatsAppUrl(form.whatsappUrl)}</span>
                    </p>
                  ) : (
                    <p className="mt-1.5 text-[11px] text-amber-700">
                      Nomor WA masih kosong — tombol WhatsApp disembunyikan sampai diisi.
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wide text-[#065F46]">
                    Label Tombol / Nama Admin WhatsApp
                  </label>
                  <input
                    type="text"
                    value={form.whatsappLabel || ''}
                    onChange={(e) => setForm({ ...form, whatsappLabel: e.target.value })}
                    placeholder="WhatsApp"
                    className="mt-1.5 w-full rounded-2xl border border-[#A7F3D0] bg-[#F0FDF4]/60 px-4 py-2.5 text-sm t-text focus:border-[#128C7E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#A7F3D0]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wide text-[#065F46]">
                    Kata-Kata Awal / Pesan Pembuka Otomatis
                  </label>
                  <textarea
                    rows={3}
                    value={form.whatsappGreeting || ''}
                    onChange={(e) => setForm({ ...form, whatsappGreeting: e.target.value })}
                    placeholder="Halo! Saya mau tanya seputar template & layanan website di sini."
                    className="mt-1.5 w-full rounded-2xl border border-[#A7F3D0] bg-[#F0FDF4]/60 px-4 py-2.5 text-sm t-text focus:border-[#128C7E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#A7F3D0]"
                  />
                  <p className="mt-1 text-[11px] opacity-65">
                    Tampil di gelembung sapaan widget WA dan otomatis terisi ke pesan chat saat pengunjung menekan kirim.
                  </p>
                </div>
              </div>

              {/* Live Card Preview */}
              <div className="lg:col-span-5 flex flex-col justify-center rounded-3xl border border-slate-200 bg-slate-50/80 p-5">
                <p className="mb-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Pratinjau Tampilan Widget
                </p>
                <div className="overflow-hidden rounded-2xl border border-[#A7F3D0] bg-white shadow-lg">
                  <div className="flex items-center gap-2.5 bg-gradient-to-r from-[#075E54] to-[#128C7E] px-3.5 py-2.5 text-white">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15">
                      <WhatsAppIcon className="h-4 w-4 text-white" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold">
                        {form.whatsappLabel?.trim() || 'WhatsApp Admin'}
                      </p>
                      <p className="text-[10px] text-emerald-100">Online • Konsultasi cepat</p>
                    </div>
                  </div>
                  <div className="bg-[#ECE6DC] p-3">
                    <div className="rounded-xl rounded-tl-xs bg-white p-2.5 text-[11px] leading-relaxed text-slate-700 shadow-2xs">
                      <p className="font-bold text-[#0E8A7C] text-[10px] mb-0.5">
                        {form.brandName || 'Excel Lovers'}
                      </p>
                      <p className="whitespace-pre-line">
                        {form.whatsappGreeting?.trim() ||
                          'Halo! Saya mau tanya seputar template & layanan website di sini.'}
                      </p>
                    </div>
                  </div>
                  <div className="bg-white px-3 py-2.5">
                    <div className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#25D366] to-[#128C7E] py-2 text-[11px] font-bold text-white">
                      <WhatsAppIcon className="h-3.5 w-3.5" />
                      <span>Kirim ke WhatsApp</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* TikTok & Instagram CP */}
          <section className="rounded-3xl border t-border t-surface p-6 sm:p-8 soft-plum-shadow">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {/* CP 2: TikTok */}
              <div className="space-y-4 rounded-2xl border t-border t-bg p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide t-primary-text">
                    <TikTokIcon className="h-3.5 w-3.5" />
                    CP 2 • TikTok
                  </span>
                  {form.tiktokUrl ? (
                    <a
                      href={form.tiktokUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold t-accent-text hover:underline"
                    >
                      Buka <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : null}
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                    Username / Handle TikTok
                  </label>
                  <input
                    type="text"
                    value={form.tiktokHandle}
                    onChange={(e) => setForm({ ...form, tiktokHandle: e.target.value })}
                    placeholder="@rings016"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                    Link Profil TikTok
                  </label>
                  <input
                    type="url"
                    value={form.tiktokUrl}
                    onChange={(e) => setForm({ ...form, tiktokUrl: e.target.value })}
                    placeholder="https://www.tiktok.com/@username (kosongkan untuk sembunyikan)"
                    className={inputClass}
                  />
                </div>
              </div>

              {/* CP 3: Instagram */}
              <div className="space-y-4 rounded-2xl border t-border t-bg p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide t-primary-text">
                    <InstagramIcon className="h-3.5 w-3.5" />
                    CP 3 • Instagram
                  </span>
                  {form.instagramUrl ? (
                    <a
                      href={form.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold t-accent-text hover:underline"
                    >
                      Buka <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : null}
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                    Username / Handle Instagram
                  </label>
                  <input
                    type="text"
                    value={form.instagramHandle || ''}
                    onChange={(e) => setForm({ ...form, instagramHandle: e.target.value })}
                    placeholder="@sijagoexcel"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                    Link Profil Instagram
                  </label>
                  <input
                    type="url"
                    value={form.instagramUrl || ''}
                    onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
                    placeholder="https://www.instagram.com/username (kosongkan untuk sembunyikan)"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>
          </section>
        </div>
      ) : null}

      {/* 5. Identitas Brand & Link Checkout Default */}
      {activeSection === 'brand' ? (
        <section className="rounded-3xl border t-border t-surface p-6 sm:p-8 soft-plum-shadow">
          <h3 className="font-editorial text-xl font-bold t-text">
            Identitas Brand &amp; Link Default Produk
          </h3>
          <p className="mt-1 text-xs opacity-70">
            Atur nama brand utama dan link fallback untuk produk yang belum memiliki link pembelian sendiri (tidak ditampilkan sebagai promosi di halaman depan).
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                Nama Brand
              </label>
              <input
                type="text"
                value={form.brandName}
                onChange={(e) => setForm({ ...form, brandName: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wide t-primary-text">
                  Link Checkout / Toko Default (Internal Produk)
                </label>
                {form.lynkUrl ? (
                  <a
                    href={form.lynkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold t-accent-text hover:underline"
                  >
                    Buka <ExternalLink className="h-3 w-3" />
                  </a>
                ) : null}
              </div>
              <input
                type="url"
                value={form.lynkUrl}
                onChange={(e) => setForm({ ...form, lynkUrl: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
        </section>
      ) : null}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full t-primary-bg px-7 py-3 text-sm font-semibold text-white shadow-md transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          <Check className="h-4 w-4" />
          <span>{saving ? 'Menyimpan...' : 'Simpan Semua Perubahan'}</span>
        </button>
      </div>
    </form>
  );
};
