-- =============================================================================
-- Excel Lovers x Daysheet.id — Supabase PostgreSQL Schema
-- Upload / jalankan file SQL ini di Supabase Dashboard -> SQL Editor -> Run.
-- =============================================================================

-- 1. Pengaturan Profil, Tampilan, Media Sosial, & Konten Halaman Publik
create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  brand_name text not null default 'Excel Lovers',
  hero_badge text not null default 'Pengolahan Data & Jasa Pembuatan Website',
  hero_title_prefix text not null default 'Data rapi,',
  hero_title_italic text not null default 'kerja ringan.',
  hero_description text not null default 'Excel Lovers × Daysheet.id membantu pengolahan data harian melalui template spreadsheet siap pakai serta jasa pembuatan website profil usaha, etalase katalog, hingga sistem admin yang rapi.',
  hero_primary_cta text not null default 'Lihat etalase',
  hero_secondary_cta text not null default 'Diskusi di TikTok',
  hero_metric_label text not null default 'Pemasukan Bulanan',
  hero_metric_value text not null default 'Rp 18.450.000',
  hero_metric_growth text not null default '+24,6%',
  hero_video_url text not null default '',
  about_eyebrow text not null default 'Tentang Excel Lovers',
  about_title text not null default 'Punya kendala spreadsheet atau butuh dibuatkan website usaha?',
  about_description text not null default 'Ceritakan kebutuhan yang sering kamu temui sehari-hari—mulai dari pencatatan kas & stok di Excel sampai pembuatan website katalog produk, company profile, dan panel admin yang mudah dipakai. Percakapan kita lanjutkan santai lewat TikTok.',
  about_cta_text text not null default 'Bahas kebutuhan lewat TikTok',
  showcase_eyebrow text not null default 'Etalase Produk & Jasa',
  showcase_title text not null default 'Template & layanan siap pakai untuk usahamu',
  showcase_description text not null default 'Pilih template pengolahan data atau jasa pembuatan website sesuai kebutuhan. Klik beli atau detail untuk melihat pratinjau lengkap dan melanjutkan lewat Lynk.id.',
  empty_state_title text not null default 'Etalase website sedang disiapkan',
  empty_state_description text not null default 'Belum ada produk yang ditampilkan di halaman ini. Kamu tetap bisa membuka toko utama kami di Lynk.id untuk melihat seluruh koleksi digital.',
  empty_state_cta text not null default 'Buka Toko di Lynk.id',
  tiktok_handle text not null default '@rings016',
  tiktok_url text not null default 'https://www.tiktok.com/@rings016',
  whatsapp_label text not null default 'WhatsApp',
  whatsapp_url text not null default 'https://wa.me/6281234567890',
  instagram_handle text not null default '@sijagoexcel',
  instagram_url text not null default 'https://www.instagram.com/',
  lynk_username text not null default 'firdasf01',
  lynk_url text not null default 'https://lynk.id/firdasf01',
  footer_note text not null default 'Membantu merapikan catatan kas, stok barang, rekap penjualan, serta membangun website yang rapi untuk mendukung usahamu.',
  projects_count_label text not null default '150+',
  service_spreadsheet_title text not null default 'Pengolahan Data & Spreadsheet',
  service_spreadsheet_desc text not null default 'Catatan kas harian, tracker stok otomatis, dan rekap penjualan bulanan berbasis Excel atau Google Sheets yang ringan dipakai.',
  service_website_title text not null default 'Jasa Pembuatan Website',
  service_website_desc text not null default 'Website profil usaha, etalase produk digital/fisik, landing page promosi, lengkap dengan panel admin agar mudah kamu kelola sendiri.',
  theme jsonb not null default '{"fontPreset":"editorial","primaryColor":"#99325A","accentColor":"#BC3469","borderColor":"#F4CADA","backgroundColor":"#FFFAF9","textColor":"#3E2333","showGridLines":true}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2. Daftar Kendala / Pain Points di Bagian Tentang
create table if not exists public.pain_points (
  id text primary key,
  title text not null,
  description text not null,
  is_visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 3. Katalog Produk & Jasa (Mendukung Link Lynk.id, Buy Now Checkout, Foto + Galeri, & Link Demo Terproteksi)
create table if not exists public.products (
  id text primary key,
  name text not null,
  description text not null default '',
  price integer null,
  lynk_url text not null,
  checkout_url text not null default '',
  demo_url text not null default '',
  category text not null default 'Keuangan',
  badge text not null default '',
  file_format text not null default 'Excel (.xlsx)',
  thumbnail_url text not null default '',
  gallery_urls jsonb not null default '[]'::jsonb,
  is_visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Konfigurasi Akses Pemilik (/admin & /kelola)
create table if not exists public.admin_config (
  id integer primary key default 1 check (id = 1),
  owner_name text not null default 'Firda',
  pin_hash text not null default '2026',
  updated_at timestamptz not null default now()
);

-- Migrasi aman jika tabel sudah dibuat sebelumnya (memastikan semua kolom terbaru ada)
alter table public.site_settings add column if not exists hero_metric_label text not null default 'Pemasukan Bulanan';
alter table public.site_settings add column if not exists hero_metric_value text not null default 'Rp 18.450.000';
alter table public.site_settings add column if not exists hero_metric_growth text not null default '+24,6%';
alter table public.site_settings add column if not exists hero_video_url text not null default '';
alter table public.site_settings add column if not exists empty_state_cta text not null default 'Buka Toko di Lynk.id';
alter table public.site_settings add column if not exists whatsapp_label text not null default 'WhatsApp';
alter table public.site_settings add column if not exists whatsapp_url text not null default 'https://wa.me/6281234567890';
alter table public.site_settings add column if not exists instagram_handle text not null default '@sijagoexcel';
alter table public.site_settings add column if not exists instagram_url text not null default 'https://www.instagram.com/';
alter table public.site_settings add column if not exists projects_count_label text not null default '150+';
alter table public.site_settings add column if not exists service_spreadsheet_title text not null default 'Pengolahan Data & Spreadsheet';
alter table public.site_settings add column if not exists service_spreadsheet_desc text not null default 'Catatan kas harian, tracker stok otomatis, dan rekap penjualan bulanan berbasis Excel atau Google Sheets yang ringan dipakai.';
alter table public.site_settings add column if not exists service_website_title text not null default 'Jasa Pembuatan Website';
alter table public.site_settings add column if not exists service_website_desc text not null default 'Website profil usaha, etalase produk digital/fisik, landing page promosi, lengkap dengan panel admin agar mudah kamu kelola sendiri.';
alter table public.site_settings add column if not exists theme jsonb not null default '{"fontPreset":"editorial","primaryColor":"#99325A","accentColor":"#BC3469","borderColor":"#F4CADA","backgroundColor":"#FFFAF9","textColor":"#3E2333","showGridLines":true}'::jsonb;

alter table public.products add column if not exists checkout_url text not null default '';
alter table public.products add column if not exists demo_url text not null default '';
alter table public.products add column if not exists file_format text not null default 'Excel (.xlsx)';
alter table public.products add column if not exists thumbnail_url text not null default '';
alter table public.products add column if not exists gallery_urls jsonb not null default '[]'::jsonb;

-- Index untuk performa query etalase publik
create index if not exists idx_products_visible_order
  on public.products (is_visible, sort_order asc, created_at desc);

create index if not exists idx_pain_points_order
  on public.pain_points (is_visible, sort_order asc);

-- Keamanan Row Level Security (RLS)
alter table public.site_settings enable row level security;
alter table public.pain_points enable row level security;
alter table public.products enable row level security;
alter table public.admin_config enable row level security;

-- Publishable/anon key hanya boleh membaca data publik aman (tidak boleh baca admin_config maupun demo_url)
drop policy if exists "Public can read site settings" on public.site_settings;
create policy "Public can read site settings"
  on public.site_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can read visible pain points" on public.pain_points;
create policy "Public can read visible pain points"
  on public.pain_points for select
  to anon, authenticated
  using (is_visible = true);

-- Cabut akses langsung tabel admin_config & kolom demo_url dari client anon
revoke all on public.admin_config from anon, authenticated;

-- Seed Data Awal
insert into public.site_settings (id) values (1) on conflict (id) do nothing;
insert into public.admin_config (id) values (1) on conflict (id) do nothing;

insert into public.pain_points (id, title, description, is_visible, sort_order) values
  ('pp-1', 'Input berulang yang menyita waktu', 'Harus menyalin angka yang sama ke banyak sheet? Susun satu lembar input utama agar rekap lain otomatis terisi.', true, 1),
  ('pp-2', 'Laporan keuangan & stok sulit dipantau', 'Data menumpuk tapi susah lihat untung-rugi dan sisa stok? Tampilkan ringkasan saldo serta peringatan restock yang langsung jelas.', true, 2),
  ('pp-3', 'Butuh website katalog & panel admin yang rapi', 'Ingin punya website resmi untuk menampilkan produk, terima pesanan, dan ubah isi halaman sendiri tanpa ribet? Kami buatkan sampai siap pakai.', true, 3)
on conflict (id) do nothing;

insert into public.products (id, name, description, price, lynk_url, checkout_url, demo_url, category, badge, file_format, thumbnail_url, gallery_urls, is_visible, sort_order) values
  (
    'prod-kas-harian',
    'Template Rekap Kas Harian',
    'Catat uang masuk dan keluar setiap hari, lalu lihat saldo akhir bulan dalam satu lembar Excel.',
    25000,
    'https://lynk.id/firdasf01',
    'https://lynk.id/firdasf01',
    '',
    'Keuangan',
    'Populer',
    'Excel (.xlsx)',
    '/covers/kas-harian.jpg',
    '[]'::jsonb,
    true,
    1
  ),
  (
    'prod-pantau-stok',
    'Tracker Stok & Restock Barang',
    'Pantau stok masuk, keluar, dan peringatan stok menipis otomatis agar jualan tidak mendadak kehabisan barang.',
    35000,
    'https://lynk.id/firdasf01',
    'https://lynk.id/firdasf01',
    '',
    'Stok',
    'Rekomendasi',
    'Excel (.xlsx)',
    '/covers/tracker-stok.jpg',
    '[]'::jsonb,
    true,
    2
  ),
  (
    'prod-rekap-penjualan',
    'Dashboard Rekap Penjualan Bulanan',
    'Rangkum omzet per produk, channel, dan tren bulanan lengkap dengan grafik otomatis yang siap dipresentasikan.',
    49000,
    'https://lynk.id/firdasf01',
    'https://lynk.id/firdasf01',
    '',
    'Penjualan',
    '',
    'Excel (.xlsx)',
    '/covers/rekap-penjualan.jpg',
    '[]'::jsonb,
    true,
    3
  ),
  (
    'prod-jasa-website',
    'Jasa Pembuatan Website Usaha & Etalase',
    'Pembuatan website company profile, landing page, atau etalase katalog lengkap dengan panel admin agar mudah tambah produk dan ubah konten sendiri.',
    null,
    'https://lynk.id/firdasf01',
    'https://lynk.id/firdasf01',
    '',
    'Jasa Website',
    'Layanan Custom',
    'Website Custom',
    '/covers/jasa-website.jpg',
    '[]'::jsonb,
    true,
    4
  )
on conflict (id) do nothing;

-- Segarkan schema cache PostgREST agar tabel langsung aktif
notify pgrst, 'reload schema';
