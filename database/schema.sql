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
  tiktok_handle text not null default '@akunmu',
  tiktok_url text not null default 'https://www.tiktok.com/',
  whatsapp_label text not null default 'WhatsApp',
  whatsapp_url text not null default '',
  whatsapp_greeting text not null default 'Halo! Saya mau tanya seputar template & layanan website di sini.',
  instagram_handle text not null default '@akunmu',
  instagram_url text not null default 'https://www.instagram.com/',
  lynk_username text not null default 'toko',
  lynk_url text not null default 'https://lynk.id',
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
  owner_name text not null default 'Admin',
  pin_hash text not null default '',
  updated_at timestamptz not null default now()
);

-- Migrasi aman jika tabel sudah dibuat sebelumnya (memastikan semua kolom terbaru ada)
alter table public.site_settings add column if not exists hero_metric_label text not null default 'Pemasukan Bulanan';
alter table public.site_settings add column if not exists hero_metric_value text not null default 'Rp 18.450.000';
alter table public.site_settings add column if not exists hero_metric_growth text not null default '+24,6%';
alter table public.site_settings add column if not exists hero_video_url text not null default '';
alter table public.site_settings add column if not exists empty_state_cta text not null default 'Buka Toko di Lynk.id';
alter table public.site_settings add column if not exists whatsapp_label text not null default 'WhatsApp';
alter table public.site_settings add column if not exists whatsapp_url text not null default '';
alter table public.site_settings add column if not exists whatsapp_greeting text not null default 'Halo! Saya mau tanya seputar template & layanan website di sini.';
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

-- Cabut akses langsung tabel sensitif dari client anon
revoke all on public.admin_config from anon, authenticated;

-- Tabel sesi admin untuk mode serverless (GitHub Pages -> Supabase RPC)
create table if not exists public.admin_sessions (
  token text primary key,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
alter table public.admin_sessions enable row level security;
revoke all on public.admin_sessions from anon, authenticated;

-- Helper internal: cocokkan PIN (mendukung plain default atau hash sha256:<hex>)
create or replace function public._check_pin_match(p_candidate text, p_stored text)
returns boolean
language sql
immutable
as $$
  select case
    when coalesce(trim(p_candidate), '') = '' or coalesce(trim(p_stored), '') = '' then false
    when p_stored like 'sha256:%' then
      ('sha256:' || encode(sha256(convert_to(trim(p_candidate), 'UTF8')), 'hex')) = trim(p_stored)
    else trim(p_candidate) = trim(p_stored)
  end;
$$;

-- Helper internal: validasi token sesi admin
create or replace function public._assert_admin_token(p_token text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.admin_sessions where expires_at <= now();
  if coalesce(trim(p_token), '') = '' or not exists (
    select 1 from public.admin_sessions where token = trim(p_token) and expires_at > now()
  ) then
    raise exception 'UNAUTHORIZED: Sesi admin tidak valid atau sudah berakhir.';
  end if;
end;
$$;

-- RPC Publik: ambil pengaturan, kendala, & produk aman TANPA demo_url
create or replace function public.get_public_site()
returns jsonb
language sql
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'version', 1,
    'ownerName', coalesce((select owner_name from public.admin_config where id = 1), 'Admin'),
    'settings', (select row_to_json(s)::jsonb from public.site_settings s where id = 1),
    'painPoints', coalesce(
      (select jsonb_agg(row_to_json(pp)::jsonb order by pp.sort_order asc) from public.pain_points pp),
      '[]'::jsonb
    ),
    'products', coalesce(
      (
        select jsonb_agg(
          (row_to_json(p)::jsonb - 'demo_url') || jsonb_build_object('has_demo', coalesce(trim(p.demo_url), '') <> '')
          order by p.sort_order asc, p.created_at asc
        )
        from public.products p
      ),
      '[]'::jsonb
    )
  );
$$;

-- RPC Publik: hasilkan embed demo minimal saat user klik Demo (tidak membocorkan url mentah di etalase)
create or replace function public.get_demo_embed_url(p_product_id text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_raw text;
  v_sheet_id text;
  v_gid text;
begin
  select demo_url into v_raw
  from public.products
  where id = p_product_id and is_visible = true
  limit 1;

  if coalesce(trim(v_raw), '') = '' then
    return '';
  end if;

  if v_raw ~* 'docs\.google\.com/spreadsheets/d/([a-zA-Z0-9_-]+)' then
    v_sheet_id := (regexp_match(v_raw, 'spreadsheets/d/([a-zA-Z0-9_-]+)'))[1];
    v_gid := (regexp_match(v_raw, 'gid=(-?\d+)'))[1];
    return 'https://docs.google.com/spreadsheets/d/' || v_sheet_id ||
      '/edit?rm=minimal&ui=2&chrome=false&widget=false&headers=false' ||
      case when v_gid is not null then '&gid=' || v_gid || '#gid=' || v_gid else '' end;
  end if;

  return trim(v_raw);
end;
$$;

-- RPC Login Admin: verifikasi PIN di server PostgreSQL & terbitkan token sesi
create or replace function public.verify_owner_pin(p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner text;
  v_stored text;
  v_token text;
begin
  select owner_name, pin_hash into v_owner, v_stored
  from public.admin_config
  where id = 1
  limit 1;

  v_owner := coalesce(v_owner, 'Admin');
  v_stored := coalesce(trim(v_stored), '');

  if v_stored = '' or not public._check_pin_match(p_pin, v_stored) then
    return jsonb_build_object('ok', false, 'ownerName', v_owner);
  end if;

  v_token := encode(sha256(convert_to(random()::text || clock_timestamp()::text || coalesce(p_pin, ''), 'UTF8')), 'hex');
  insert into public.admin_sessions (token, expires_at)
  values (v_token, now() + interval '7 days');

  return jsonb_build_object('ok', true, 'ownerName', v_owner, 'token', v_token);
end;
$$;

-- RPC Admin: ambil payload lengkap termasuk demo_url
create or replace function public.get_admin_site(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public._assert_admin_token(p_token);
  return jsonb_build_object(
    'version', 1,
    'ownerName', coalesce((select owner_name from public.admin_config where id = 1), 'Admin'),
    'settings', (select row_to_json(s)::jsonb from public.site_settings s where id = 1),
    'painPoints', coalesce(
      (select jsonb_agg(row_to_json(pp)::jsonb order by pp.sort_order asc) from public.pain_points pp),
      '[]'::jsonb
    ),
    'products', coalesce(
      (
        select jsonb_agg(
          row_to_json(p)::jsonb || jsonb_build_object('has_demo', coalesce(trim(p.demo_url), '') <> '')
          order by p.sort_order asc, p.created_at asc
        )
        from public.products p
      ),
      '[]'::jsonb
    )
  );
end;
$$;

-- RPC Admin: simpan pengaturan situs & tema
create or replace function public.admin_save_settings(p_token text, p_settings jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.site_settings;
begin
  perform public._assert_admin_token(p_token);

  update public.site_settings set
    brand_name = coalesce(p_settings->>'brandName', brand_name),
    hero_badge = coalesce(p_settings->>'heroBadge', hero_badge),
    hero_title_prefix = coalesce(p_settings->>'heroTitlePrefix', hero_title_prefix),
    hero_title_italic = coalesce(p_settings->>'heroTitleItalic', hero_title_italic),
    hero_description = coalesce(p_settings->>'heroDescription', hero_description),
    hero_primary_cta = coalesce(p_settings->>'heroPrimaryCta', hero_primary_cta),
    hero_secondary_cta = coalesce(p_settings->>'heroSecondaryCta', hero_secondary_cta),
    hero_metric_label = coalesce(p_settings->>'heroMetricLabel', hero_metric_label),
    hero_metric_value = coalesce(p_settings->>'heroMetricValue', hero_metric_value),
    hero_metric_growth = coalesce(p_settings->>'heroMetricGrowth', hero_metric_growth),
    hero_video_url = coalesce(p_settings->>'heroVideoUrl', hero_video_url),
    about_eyebrow = coalesce(p_settings->>'aboutEyebrow', about_eyebrow),
    about_title = coalesce(p_settings->>'aboutTitle', about_title),
    about_description = coalesce(p_settings->>'aboutDescription', about_description),
    about_cta_text = coalesce(p_settings->>'aboutCtaText', about_cta_text),
    showcase_eyebrow = coalesce(p_settings->>'showcaseEyebrow', showcase_eyebrow),
    showcase_title = coalesce(p_settings->>'showcaseTitle', showcase_title),
    showcase_description = coalesce(p_settings->>'showcaseDescription', showcase_description),
    empty_state_title = coalesce(p_settings->>'emptyStateTitle', empty_state_title),
    empty_state_description = coalesce(p_settings->>'emptyStateDescription', empty_state_description),
    empty_state_cta = coalesce(p_settings->>'emptyStateCta', empty_state_cta),
    tiktok_handle = coalesce(p_settings->>'tiktokHandle', tiktok_handle),
    tiktok_url = coalesce(p_settings->>'tiktokUrl', tiktok_url),
    whatsapp_label = coalesce(p_settings->>'whatsappLabel', whatsapp_label),
    whatsapp_url = coalesce(p_settings->>'whatsappUrl', whatsapp_url),
    whatsapp_greeting = coalesce(p_settings->>'whatsappGreeting', whatsapp_greeting),
    instagram_handle = coalesce(p_settings->>'instagramHandle', instagram_handle),
    instagram_url = coalesce(p_settings->>'instagramUrl', instagram_url),
    lynk_username = coalesce(p_settings->>'lynkUsername', lynk_username),
    lynk_url = coalesce(p_settings->>'lynkUrl', lynk_url),
    footer_note = coalesce(p_settings->>'footerNote', footer_note),
    projects_count_label = coalesce(p_settings->>'projectsCountLabel', projects_count_label),
    service_spreadsheet_title = coalesce(p_settings->>'serviceSpreadsheetTitle', service_spreadsheet_title),
    service_spreadsheet_desc = coalesce(p_settings->>'serviceSpreadsheetDesc', service_spreadsheet_desc),
    service_website_title = coalesce(p_settings->>'serviceWebsiteTitle', service_website_title),
    service_website_desc = coalesce(p_settings->>'serviceWebsiteDesc', service_website_desc),
    theme = case when p_settings ? 'theme' then p_settings->'theme' else theme end,
    updated_at = now()
  where id = 1
  returning * into v_row;

  return row_to_json(v_row)::jsonb;
end;
$$;

-- RPC Admin: simpan daftar kendala / pain points
create or replace function public.admin_save_pain_points(p_token text, p_pain_points jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item jsonb;
  v_idx integer := 0;
begin
  perform public._assert_admin_token(p_token);
  delete from public.pain_points;

  for v_item in select * from jsonb_array_elements(coalesce(p_pain_points, '[]'::jsonb))
  loop
    v_idx := v_idx + 1;
    insert into public.pain_points (id, title, description, is_visible, sort_order)
    values (
      coalesce(nullif(v_item->>'id', ''), 'pp-' || substr(md5(random()::text || v_idx::text), 1, 8)),
      coalesce(v_item->>'title', ''),
      coalesce(v_item->>'description', ''),
      coalesce((v_item->>'isVisible')::boolean, true),
      v_idx
    );
  end loop;

  return coalesce(
    (select jsonb_agg(row_to_json(pp)::jsonb order by pp.sort_order asc) from public.pain_points pp),
    '[]'::jsonb
  );
end;
$$;

-- RPC Admin: tambah atau ubah produk
create or replace function public.admin_upsert_product(p_token text, p_product jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id text;
  v_next_order integer;
  v_row public.products;
begin
  perform public._assert_admin_token(p_token);
  v_id := nullif(trim(coalesce(p_product->>'id', '')), '');

  if v_id is not null and exists (select 1 from public.products where id = v_id) then
    update public.products set
      name = coalesce(p_product->>'name', name),
      description = coalesce(p_product->>'description', description),
      price = case when p_product ? 'price' then nullif(p_product->>'price', '')::integer else price end,
      lynk_url = coalesce(p_product->>'lynkUrl', lynk_url),
      checkout_url = coalesce(p_product->>'checkoutUrl', checkout_url),
      demo_url = coalesce(p_product->>'demoUrl', demo_url),
      category = coalesce(p_product->>'category', category),
      badge = coalesce(p_product->>'badge', badge),
      file_format = coalesce(p_product->>'fileFormat', file_format),
      thumbnail_url = coalesce(p_product->>'thumbnailUrl', thumbnail_url),
      gallery_urls = case when p_product ? 'galleryUrls' then coalesce(p_product->'galleryUrls', '[]'::jsonb) else gallery_urls end,
      is_visible = case when p_product ? 'isVisible' then (p_product->>'isVisible')::boolean else is_visible end,
      updated_at = now()
    where id = v_id
    returning * into v_row;
  else
    select coalesce(max(sort_order), 0) + 1 into v_next_order from public.products;
    v_id := coalesce(v_id, 'prod-' || substr(md5(random()::text || clock_timestamp()::text), 1, 8));
    insert into public.products (
      id, name, description, price, lynk_url, checkout_url, demo_url,
      category, badge, file_format, thumbnail_url, gallery_urls, is_visible, sort_order
    ) values (
      v_id,
      coalesce(p_product->>'name', 'Produk Baru'),
      coalesce(p_product->>'description', ''),
      nullif(p_product->>'price', '')::integer,
      coalesce(p_product->>'lynkUrl', 'https://lynk.id/firdasf01'),
      coalesce(p_product->>'checkoutUrl', coalesce(p_product->>'lynkUrl', 'https://lynk.id/firdasf01')),
      coalesce(p_product->>'demoUrl', ''),
      coalesce(p_product->>'category', 'Umum'),
      coalesce(p_product->>'badge', ''),
      coalesce(p_product->>'fileFormat', 'Excel (.xlsx)'),
      coalesce(p_product->>'thumbnailUrl', ''),
      coalesce(p_product->'galleryUrls', '[]'::jsonb),
      coalesce((p_product->>'isVisible')::boolean, true),
      v_next_order
    )
    returning * into v_row;
  end if;

  return row_to_json(v_row)::jsonb || jsonb_build_object('has_demo', coalesce(trim(v_row.demo_url), '') <> '');
end;
$$;

-- RPC Admin: hapus produk
create or replace function public.admin_delete_product(p_token text, p_id text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public._assert_admin_token(p_token);
  delete from public.products where id = p_id;
  return found;
end;
$$;

-- RPC Admin: urutkan ulang produk
create or replace function public.admin_reorder_products(p_token text, p_ordered_ids jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id text;
  v_idx integer := 0;
begin
  perform public._assert_admin_token(p_token);
  for v_id in select jsonb_array_elements_text(coalesce(p_ordered_ids, '[]'::jsonb))
  loop
    v_idx := v_idx + 1;
    update public.products set sort_order = v_idx where id = v_id;
  end loop;

  return coalesce(
    (
      select jsonb_agg(
        row_to_json(p)::jsonb || jsonb_build_object('has_demo', coalesce(trim(p.demo_url), '') <> '')
        order by p.sort_order asc, p.created_at asc
      )
      from public.products p
    ),
    '[]'::jsonb
  );
end;
$$;

-- RPC Admin: ubah nama pemilik & PIN (disimpan sebagai hash sha256)
create or replace function public.admin_update_config(p_token text, p_owner_name text, p_new_pin text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner text;
begin
  perform public._assert_admin_token(p_token);

  update public.admin_config set
    owner_name = coalesce(nullif(trim(p_owner_name), ''), owner_name),
    pin_hash = case
      when coalesce(trim(p_new_pin), '') <> '' then
        'sha256:' || encode(sha256(convert_to(trim(p_new_pin), 'UTF8')), 'hex')
      else pin_hash
    end,
    updated_at = now()
  where id = 1
  returning owner_name into v_owner;

  if coalesce(trim(p_new_pin), '') <> '' then
    delete from public.admin_sessions where token <> trim(p_token);
  end if;

  return jsonb_build_object('ownerName', coalesce(v_owner, 'Admin'));
end;
$$;

-- Tabel Analitik Pengunjung & Template Berbasis IP Unik
create table if not exists public.analytics_uniques (
  id bigint generated always as identity primary key,
  event_type text not null check (event_type in ('web_view', 'product_view', 'product_click')),
  product_id text not null default '',
  ip_hash text not null,
  created_at timestamptz not null default now(),
  unique (event_type, product_id, ip_hash)
);

create index if not exists idx_analytics_event_product
  on public.analytics_uniques (event_type, product_id);

alter table public.analytics_uniques enable row level security;
revoke all on public.analytics_uniques from anon, authenticated;

-- RPC Publik: catat hit unik berdasarkan IP pengunjung (1 IP = maks 1 per jenis & produk)
create or replace function public.track_analytics_event(
  p_event_type text,
  p_product_id text default '',
  p_ip_hash text default ''
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_type text := trim(coalesce(p_event_type, ''));
  v_prod text := trim(coalesce(p_product_id, ''));
  v_hash text := trim(coalesce(p_ip_hash, ''));
  v_hdrs jsonb;
  v_raw_ip text;
begin
  if v_type not in ('web_view', 'product_view', 'product_click') then
    return;
  end if;
  if v_type = 'web_view' then
    v_prod := '';
  elsif v_prod = '' then
    return;
  end if;

  if v_hash = '' then
    begin
      v_hdrs := coalesce(current_setting('request.headers', true), '{}')::jsonb;
    exception when others then
      v_hdrs := '{}'::jsonb;
    end;
    v_raw_ip := coalesce(
      nullif(trim(v_hdrs->>'cf-connecting-ip'), ''),
      nullif(trim(split_part(coalesce(v_hdrs->>'x-forwarded-for', ''), ',', 1)), ''),
      nullif(trim(v_hdrs->>'x-real-ip'), ''),
      nullif(trim(v_hdrs->>'user-agent'), ''),
      'anonymous'
    );
    v_hash := encode(sha256(convert_to(v_raw_ip, 'UTF8')), 'hex');
  end if;

  insert into public.analytics_uniques (event_type, product_id, ip_hash)
  values (v_type, v_prod, v_hash)
  on conflict (event_type, product_id, ip_hash) do nothing;
end;
$$;

-- RPC Admin: ambil ringkasan total unique web views serta views & klik unik per template
create or replace function public.get_admin_analytics(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_web_views integer := 0;
  v_prod_views integer := 0;
  v_prod_clicks integer := 0;
  v_products jsonb := '[]'::jsonb;
begin
  perform public._assert_admin_token(p_token);

  select count(*)::integer into v_web_views
  from public.analytics_uniques
  where event_type = 'web_view';

  select count(*)::integer into v_prod_views
  from public.analytics_uniques
  where event_type = 'product_view';

  select count(*)::integer into v_prod_clicks
  from public.analytics_uniques
  where event_type = 'product_click';

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'productId', p.id,
        'uniqueViews', coalesce((
          select count(*)::integer from public.analytics_uniques a
          where a.event_type = 'product_view' and a.product_id = p.id
        ), 0),
        'uniqueClicks', coalesce((
          select count(*)::integer from public.analytics_uniques a
          where a.event_type = 'product_click' and a.product_id = p.id
        ), 0)
      )
      order by p.sort_order asc, p.created_at asc
    ),
    '[]'::jsonb
  ) into v_products
  from public.products p;

  return jsonb_build_object(
    'totalUniqueWebViews', v_web_views,
    'totalUniqueProductViews', v_prod_views,
    'totalUniqueProductClicks', v_prod_clicks,
    'products', v_products,
    'updatedAt', now()
  );
end;
$$;

-- Izinkan client anonim memanggil RPC (keamanan mutlak diverifikasi di dalam fungsi)
grant execute on function public.get_public_site() to anon, authenticated;
grant execute on function public.get_demo_embed_url(text) to anon, authenticated;
grant execute on function public.verify_owner_pin(text) to anon, authenticated;
grant execute on function public.get_admin_site(text) to anon, authenticated;
grant execute on function public.admin_save_settings(text, jsonb) to anon, authenticated;
grant execute on function public.admin_save_pain_points(text, jsonb) to anon, authenticated;
grant execute on function public.admin_upsert_product(text, jsonb) to anon, authenticated;
grant execute on function public.admin_delete_product(text, text) to anon, authenticated;
grant execute on function public.admin_reorder_products(text, jsonb) to anon, authenticated;
grant execute on function public.admin_update_config(text, text, text) to anon, authenticated;
grant execute on function public.track_analytics_event(text, text, text) to anon, authenticated;
grant execute on function public.get_admin_analytics(text) to anon, authenticated;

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
    'https://lynk.id',
    'https://lynk.id',
    '',
    'Keuangan',
    'Populer',
    'Excel (.xlsx)',
    '',
    '[]'::jsonb,
    true,
    1
  ),
  (
    'prod-pantau-stok',
    'Tracker Stok & Restock Barang',
    'Pantau stok masuk, keluar, dan peringatan stok menipis otomatis agar jualan tidak mendadak kehabisan barang.',
    35000,
    'https://lynk.id',
    'https://lynk.id',
    '',
    'Stok',
    'Rekomendasi',
    'Excel (.xlsx)',
    '',
    '[]'::jsonb,
    true,
    2
  ),
  (
    'prod-rekap-penjualan',
    'Dashboard Rekap Penjualan Bulanan',
    'Rangkum omzet per produk, channel, dan tren bulanan lengkap dengan grafik otomatis yang siap dipresentasikan.',
    49000,
    'https://lynk.id',
    'https://lynk.id',
    '',
    'Penjualan',
    '',
    'Excel (.xlsx)',
    '',
    '[]'::jsonb,
    true,
    3
  ),
  (
    'prod-jasa-website',
    'Jasa Pembuatan Website Usaha & Etalase',
    'Pembuatan website company profile, landing page, atau etalase katalog lengkap dengan panel admin agar mudah tambah produk dan ubah konten sendiri.',
    null,
    'https://lynk.id',
    'https://lynk.id',
    '',
    'Jasa Website',
    'Layanan Custom',
    'Website Custom',
    '',
    '[]'::jsonb,
    true,
    4
  )
on conflict (id) do nothing;

-- Segarkan schema cache PostgREST agar tabel langsung aktif
notify pgrst, 'reload schema';
