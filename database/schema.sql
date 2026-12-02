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
  showcase_description text not null default 'Pilih template pengolahan data, budgeting, financial tracker, habit tracker, atau layanan custom sesuai kebutuhanmu.',
  empty_state_title text not null default 'Etalase website sedang disiapkan',
  empty_state_description text not null default 'Belum ada produk yang ditampilkan saat ini. Kamu tetap bisa menghubungi admin langsung untuk konsultasi kebutuhanmu.',
  empty_state_cta text not null default 'Konsultasi Sekarang',
  tiktok_handle text not null default '@rings016',
  tiktok_url text not null default 'https://www.tiktok.com/@rings016',
  whatsapp_label text not null default 'WhatsApp',
  whatsapp_url text not null default '',
  whatsapp_greeting text not null default 'Halo! Saya mau tanya seputar template & layanan website di sini.',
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
  v_clean text;
  v_sheet_id text;
  v_pub_id text;
  v_gid text;
begin
  select demo_url into v_raw
  from public.products
  where id = p_product_id and is_visible = true
  limit 1;

  v_clean := trim(coalesce(v_raw, ''));
  if v_clean = '' then
    return '';
  end if;

  if v_clean !~* '^https?://' then
    v_clean := 'https://' || regexp_replace(v_clean, '^/+', '');
  end if;

  if v_clean ~* 'docs\.google\.com/spreadsheets/(?:u/\d+/)?d/e/([a-zA-Z0-9_-]+)' then
    v_pub_id := (regexp_match(v_clean, 'spreadsheets/(?:u/\d+/)?d/e/([a-zA-Z0-9_-]+)'))[1];
    v_gid := (regexp_match(v_clean, 'gid=(-?\d+)'))[1];
    return 'https://docs.google.com/spreadsheets/d/e/' || v_pub_id ||
      '/pubhtml?widget=true&headers=false' ||
      case when v_gid is not null then '&gid=' || v_gid else '' end;
  end if;

  if v_clean ~* 'docs\.google\.com/spreadsheets/(?:u/\d+/)?d/([a-zA-Z0-9_-]+)' then
    v_sheet_id := (regexp_match(v_clean, 'spreadsheets/(?:u/\d+/)?d/([a-zA-Z0-9_-]+)'))[1];
    v_gid := (regexp_match(v_clean, 'gid=(-?\d+)'))[1];
    return 'https://docs.google.com/spreadsheets/d/' || v_sheet_id ||
      '/edit?rm=minimal&ui=2' ||
      case when v_gid is not null then '&gid=' || v_gid || '#gid=' || v_gid else '' end;
  end if;

  if v_clean ~* 'drive\.google\.com/file/d/([a-zA-Z0-9_-]+)' then
    v_sheet_id := (regexp_match(v_clean, 'file/d/([a-zA-Z0-9_-]+)'))[1];
    return 'https://drive.google.com/file/d/' || v_sheet_id || '/preview';
  end if;

  return v_clean;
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
      checkout_url = coalesce(nullif(trim(p_product->>'checkoutUrl'), ''), checkout_url),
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
      coalesce(nullif(trim(coalesce(p_product->>'checkoutUrl', '')), ''), coalesce(p_product->>'lynkUrl', 'https://lynk.id/firdasf01')),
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

-- =============================================================================
-- Kotak Masukan & Saran Pengunjung (Anti-Spam: Maksimal 1 IP = 1 Komentar)
-- =============================================================================
create table if not exists public.site_feedback (
  id text primary key,
  sender_name text not null default 'Pengunjung',
  message text not null check (char_length(message) between 5 and 600),
  ip_hash text not null unique,
  created_at timestamptz not null default now()
);

create index if not exists idx_site_feedback_created_at
  on public.site_feedback (created_at desc);

alter table public.site_feedback enable row level security;
revoke all on public.site_feedback from anon, authenticated;

create or replace function public._resolve_client_ip_hash(p_ip_hash text default '')
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hash text := trim(coalesce(p_ip_hash, ''));
  v_hdrs jsonb;
  v_raw_ip text;
begin
  if v_hash <> '' then
    return v_hash;
  end if;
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
  return encode(sha256(convert_to(v_raw_ip, 'UTF8')), 'hex');
end;
$$;

-- RPC Publik: cek apakah IP pengunjung sudah pernah mengirim masukan
create or replace function public.get_feedback_status(p_ip_hash text default '')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hash text := public._resolve_client_ip_hash(p_ip_hash);
begin
  return jsonb_build_object(
    'alreadySubmitted',
    exists(select 1 from public.site_feedback where ip_hash = v_hash)
  );
end;
$$;

-- RPC Publik: kirim 1 masukan per IP (ketat anti-spam & anti-DoS)
create or replace function public.submit_site_feedback(
  p_name text default '',
  p_message text default '',
  p_ip_hash text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text := left(coalesce(nullif(trim(p_name), ''), 'Pengunjung'), 60);
  v_msg text := trim(coalesce(p_message, ''));
  v_hash text := public._resolve_client_ip_hash(p_ip_hash);
  v_id text;
  v_row public.site_feedback;
begin
  if char_length(v_msg) < 5 then
    return jsonb_build_object('ok', false, 'error', 'Masukan minimal 5 karakter.');
  end if;
  if char_length(v_msg) > 600 then
    return jsonb_build_object('ok', false, 'error', 'Masukan maksimal 600 karakter.');
  end if;

  if exists(select 1 from public.site_feedback where ip_hash = v_hash) then
    return jsonb_build_object(
      'ok', false,
      'alreadySubmitted', true,
      'error', 'Alamat IP Anda sudah mengirim masukan. Maksimal 1 masukan per IP untuk mencegah spam.'
    );
  end if;

  v_id := 'fb-' || substr(md5(random()::text || clock_timestamp()::text || v_hash), 1, 10);
  insert into public.site_feedback (id, sender_name, message, ip_hash)
  values (v_id, v_name, v_msg, v_hash)
  on conflict (ip_hash) do nothing
  returning * into v_row;

  if v_row.id is null then
    return jsonb_build_object(
      'ok', false,
      'alreadySubmitted', true,
      'error', 'Alamat IP Anda sudah mengirim masukan. Maksimal 1 masukan per IP untuk mencegah spam.'
    );
  end if;

  return jsonb_build_object(
    'ok', true,
    'alreadySubmitted', true,
    'item', jsonb_build_object(
      'id', v_row.id,
      'senderName', v_row.sender_name,
      'message', v_row.message,
      'createdAt', v_row.created_at
    )
  );
end;
$$;

-- RPC Admin: daftar masukan pengunjung
create or replace function public.get_admin_feedback(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public._assert_admin_token(p_token);
  return coalesce(
    (
      select jsonb_agg(
        jsonb_build_object(
          'id', f.id,
          'senderName', f.sender_name,
          'message', f.message,
          'createdAt', f.created_at
        )
        order by f.created_at desc
      )
      from (
        select id, sender_name, message, created_at
        from public.site_feedback
        order by created_at desc
        limit 100
      ) f
    ),
    '[]'::jsonb
  );
end;
$$;

-- RPC Admin: hapus masukan pengunjung
create or replace function public.admin_delete_feedback(p_token text, p_id text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public._assert_admin_token(p_token);
  delete from public.site_feedback where id = p_id;
  return found;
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
grant execute on function public.get_feedback_status(text) to anon, authenticated;
grant execute on function public.submit_site_feedback(text, text, text) to anon, authenticated;
grant execute on function public.get_admin_feedback(text) to anon, authenticated;
grant execute on function public.admin_delete_feedback(text, text) to anon, authenticated;

-- Pastikan service_role (dipakai backend Node & Cloudflare Worker) punya izin penuh pada schema & semua tabel/sequence
grant usage on schema public to service_role;
grant all privileges on table
  public.site_settings,
  public.pain_points,
  public.products,
  public.admin_config,
  public.admin_sessions,
  public.analytics_uniques,
  public.site_feedback
to service_role;
grant all privileges on all sequences in schema public to service_role;

-- Seed Data Awal
insert into public.site_settings (id) values (1) on conflict (id) do nothing;
insert into public.admin_config (id) values (1) on conflict (id) do nothing;

insert into public.pain_points (id, title, description, is_visible, sort_order) values
  ('pp-1', 'Input berulang yang menyita waktu', 'Harus menyalin angka yang sama ke banyak sheet? Susun satu lembar input utama agar rekap lain otomatis terisi.', true, 1),
  ('pp-2', 'Laporan keuangan & stok sulit dipantau', 'Data menumpuk tapi susah lihat untung-rugi dan sisa stok? Tampilkan ringkasan saldo serta peringatan restock yang langsung jelas.', true, 2),
  ('pp-3', 'Butuh website katalog & panel admin yang rapi', 'Ingin punya website resmi untuk menampilkan produk, terima pesanan, dan ubah isi halaman sendiri tanpa ribet? Kami buatkan sampai siap pakai.', true, 3)
on conflict (id) do nothing;

-- Hapus sampel lama bawaan awal (jika masih ada) dan isi 24 template lengkap sesuai katalog + layanan custom
delete from public.products
where id in ('prod-kas-harian', 'prod-pantau-stok', 'prod-rekap-penjualan', 'prod-jasa-website');

insert into public.products (id, name, description, price, lynk_url, checkout_url, demo_url, category, badge, file_format, thumbnail_url, gallery_urls, is_visible, sort_order) values
  ('lynk-financial-tracker-pro', 'Financial Tracker Pro Edition', 'Template Financial Tracker versi Pro untuk mencatat pemasukan, pengeluaran, aset, dan ringkasan kondisi keuangan secara lengkap dan otomatis.', 99000, 'https://lynk.id/firdasf01/v2rpkvwg32l3', 'https://lynk.id/firdasf01/v2rpkvwg32l3/checkout', '', 'Financial Tracker', 'New Product', 'Spreadsheet', 'https://cdn.lynkid.my.id/products/15-01-2026/1768483978651_7103451.png', '[]'::jsonb, true, 1),
  ('lynk-monthly-budget-avengers', 'Monthly Personal Budgeting (Avengers Edition)', 'Template budgeting bulanan tema Avengers untuk mengatur alokasi pos kebutuhan, tabungan, dan realisasi pengeluaran tiap bulan.', 29000, 'https://lynk.id/firdasf01/N9Y454W', 'https://lynk.id/firdasf01/N9Y454W/checkout', '', 'Monthly Personal Budgeting', '', 'Spreadsheet', 'https://cdn.lynkid.my.id/products/26-01-2025/1737906412548_6157078', '[]'::jsonb, true, 2),
  ('lynk-monthly-budget-pink', 'Monthly Personal Budgeting (Pink Edition)', 'Template budgeting bulanan bernuansa Pink estetik untuk memantau anggaran gaji, pengeluaran harian, dan sisa dana bulanan dengan rapi.', 29000, 'https://lynk.id/firdasf01/pJLkg5P', 'https://lynk.id/firdasf01/pJLkg5P/checkout', '', 'Monthly Personal Budgeting', 'Populer', 'Spreadsheet', 'https://cdn.lynkid.my.id/products/26-01-2025/1737906461413_1548206', '[]'::jsonb, true, 3),
  ('lynk-monthly-budget-blue', 'Monthly Personal Budgeting (Blue Edition)', 'Template budgeting bulanan tema Blue yang bersih untuk merencanakan anggaran bulanan dan mengevaluasi pengeluaran secara cepat.', 29000, 'https://lynk.id/firdasf01/294DlBE', 'https://lynk.id/firdasf01/294DlBE/checkout', '', 'Monthly Personal Budgeting', '', 'Spreadsheet', 'https://cdn.lynkid.my.id/products/26-01-2025/1737906503853_7045680', '[]'::jsonb, true, 4),
  ('lynk-annual-budget-flower', 'Annual Personal Budgeting (Flower Edition)', 'Template perencanaan keuangan tahunan edisi Flower untuk merekap cashflow 12 bulan, target tabungan, dan evaluasi anggaran setahun penuh.', 59000, 'https://lynk.id/firdasf01/V99maMd', 'https://lynk.id/firdasf01/V99maMd/checkout', '', 'Annual Personal Budgeting', '', 'Spreadsheet', 'https://cdn.lynkid.my.id/products/26-01-2025/1737906623542_3775122', '[]'::jsonb, true, 5),
  ('lynk-annual-budget-cat', 'Annual Personal Budgeting (Cat Edition)', 'Template budgeting tahunan bertema Cat yang menggemaskan untuk melihat ringkasan pemasukan, pengeluaran, dan progres tabungan sepanjang tahun.', 59000, 'https://lynk.id/firdasf01/4qzzw9k', 'https://lynk.id/firdasf01/4qzzw9k/checkout', '', 'Annual Personal Budgeting', '', 'Spreadsheet', 'https://cdn.lynkid.my.id/products/26-01-2025/1737906721545_5781787', '[]'::jsonb, true, 6),
  ('lynk-financial-tracker-teddy', 'Financial Tracker (Teddy Bear Edition)', 'Financial Tracker lengkap edisi Teddy Bear untuk mencatat arus kas harian, saldo rekening, budget, dan grafik ringkasan keuangan pribadi.', 99000, 'https://lynk.id/firdasf01/L22eM0n', 'https://lynk.id/firdasf01/L22eM0n/checkout', '', 'Financial Tracker', '', 'Spreadsheet', 'https://cdn.lynkid.my.id/products/26-01-2025/1737907117260_6695004', '[]'::jsonb, true, 7),
  ('lynk-financial-tracker-astronot', 'Financial Tracker (Astronot Edition)', 'Financial Tracker edisi Astronot untuk memantau transaksi keuangan, kategori pengeluaran, target tabungan, dan ringkasan visual otomatis.', 100000, 'https://lynk.id/firdasf01/VoRkxOY', 'https://lynk.id/firdasf01/VoRkxOY/checkout', '', 'Financial Tracker', '', 'Spreadsheet', 'https://cdn.lynkid.my.id/products/26-01-2025/1737907172440_8818399', '[]'::jsonb, true, 8),
  ('lynk-financial-tracker-cat', 'Financial Tracker (Cat Edition)', 'Financial Tracker edisi Cat dengan tampilan rapi dan dashboard otomatis untuk membantu pengelolaan keuangan harian maupun bulanan.', 100000, 'https://lynk.id/firdasf01/bZ1nQYo', 'https://lynk.id/firdasf01/bZ1nQYo/checkout', '', 'Financial Tracker', '', 'Spreadsheet', 'https://cdn.lynkid.my.id/products/26-01-2025/1737906973909_1806790', '[]'::jsonb, true, 9),
  ('lynk-financial-tracker-flower', 'Financial Tracker (Flower Edition)', 'Financial Tracker edisi Flower dengan desain lembut untuk pencatatan kas, alokasi dana, dan grafik ringkasan otomatis.', 100000, 'https://lynk.id/firdasf01/LqEEzdX', 'https://lynk.id/firdasf01/LqEEzdX/checkout', '', 'Financial Tracker', '', 'Spreadsheet', 'https://cdn.lynkid.my.id/products/26-01-2025/1737907047358_7124279', '[]'::jsonb, true, 10),
  ('lynk-financial-tracker-lotso', 'Financial Tracker (Lotso Edition)', 'Financial Tracker edisi karakter Lotso dengan fitur lengkap pencatatan pemasukan, pengeluaran, dan laporan saldo terintegrasi.', 100000, 'https://lynk.id/firdasf01/vdXrazo', 'https://lynk.id/firdasf01/vdXrazo/checkout', '', 'Financial Tracker', '', 'Spreadsheet', 'https://cdn.lynkid.my.id/products/26-01-2025/1737907310762_6847241', '[]'::jsonb, true, 11),
  ('lynk-financial-tracker-gudetama', 'Financial Tracker (Gudetama Edition)', 'Financial Tracker edisi Gudetama yang fun dan praktis untuk memantau uang masuk, uang keluar, dan target finansial pribadi.', 100000, 'https://lynk.id/firdasf01/llaYmDq', 'https://lynk.id/firdasf01/llaYmDq/checkout', '', 'Financial Tracker', '', 'Spreadsheet', 'https://cdn.lynkid.my.id/products/26-01-2025/1737907265726_3628635', '[]'::jsonb, true, 12),
  ('lynk-financial-tracker-doraemon', 'Financial Tracker Doraemon Edition', 'Financial Tracker edisi Doraemon untuk mengelola anggaran, memonitor pos pengeluaran, dan menjaga cashflow pribadi tetap sehat.', 100000, 'https://lynk.id/firdasf01/OApOD9E', 'https://lynk.id/firdasf01/OApOD9E/checkout', '', 'Financial Tracker', '', 'Spreadsheet', 'https://cdn.lynkid.my.id/products/15-03-2025/1741987719863_5614674', '[]'::jsonb, true, 13),
  ('lynk-habit-tracker-flower', 'Habit Tracker (Flower Edition)', 'Template Habit Tracker bertema Flower untuk membangun rutinitas harian, memantau konsistensi, dan melihat persentase progres otomatis.', 39000, 'https://lynk.id/firdasf01/VPPDGx5', 'https://lynk.id/firdasf01/VPPDGx5/checkout', '', 'Habit Tracker', '', 'Spreadsheet', 'https://cdn.lynkid.my.id/products/26-01-2025/1737907410994_2642669', '[]'::jsonb, true, 14),
  ('lynk-habit-tracker-cat', 'Habit Tracker (Cat Edition)', 'Template Habit Tracker edisi Cat untuk melacak kebiasaan baik harian dan mengevaluasi pencapaian target mingguan maupun bulanan.', 39000, 'https://lynk.id/firdasf01/wnoov0X', 'https://lynk.id/firdasf01/wnoov0X/checkout', '', 'Habit Tracker', '', 'Spreadsheet', 'https://cdn.lynkid.my.id/products/26-01-2025/1737907450357_2837380', '[]'::jsonb, true, 15),
  ('lynk-habit-tracker-bw', 'Habit Tracker (Black & White Edition)', 'Template Habit Tracker minimalis hitam-putih yang bersih dan fokus untuk mencatat rutinitas produktif setiap hari.', 39000, 'https://lynk.id/firdasf01/zL3Z5Jx', 'https://lynk.id/firdasf01/zL3Z5Jx/checkout', '', 'Habit Tracker', '', 'Spreadsheet', 'https://cdn.lynkid.my.id/products/26-01-2025/1737907492344_7698106', '[]'::jsonb, true, 16),
  ('lynk-habit-tracker-green', 'Habit Tracker (Green Edition)', 'Template Habit Tracker nuansa hijau segar untuk menjaga konsistensi kebiasaan positif dengan ringkasan persentase otomatis.', 39000, 'https://lynk.id/firdasf01/dbgawME', 'https://lynk.id/firdasf01/dbgawME/checkout', '', 'Habit Tracker', '', 'Spreadsheet', 'https://cdn.lynkid.my.id/products/26-01-2025/1737907536652_8280881', '[]'::jsonb, true, 17),
  ('lynk-weekly-planner', 'Weekly Planner', 'Weekly Planner dengan 5 tema dalam 1 template untuk mengatur agenda mingguan, daftar prioritas tugas, dan jadwal kegiatan.', 49000, 'https://lynk.id/firdasf01/l5wA620', 'https://lynk.id/firdasf01/l5wA620/checkout', '', 'Special Edition', '5 Tema', 'Spreadsheet', 'https://cdn.lynkid.my.id/products/26-01-2025/1737907664536_7218250', '[]'::jsonb, true, 18),
  ('lynk-travel-planner-unicorn', 'Travel Planner (Unicorn Edition)', 'Template Travel Planner edisi Unicorn untuk merencanakan itinerary liburan, checklist barang bawaan, akomodasi, hingga anggaran perjalanan.', 199000, 'https://lynk.id/firdasf01/KzXYYma', 'https://lynk.id/firdasf01/KzXYYma/checkout', '', 'Special Edition', '', 'Spreadsheet', 'https://cdn.lynkid.my.id/products/26-01-2025/1737906003387_4187038', '[]'::jsonb, true, 19),
  ('lynk-personal-assistant', 'Personal Assistant', 'Personal Assistant dengan 5 tema dalam 1 template untuk mengorganisir kegiatan harian, jadwal prioritas, dan keuangan pribadimu.', 159000, 'https://lynk.id/firdasf01/DvY9BmJ', 'https://lynk.id/firdasf01/DvY9BmJ/checkout', '', 'Special Edition', '5 Tema', 'Spreadsheet', 'https://cdn.lynkid.my.id/products/26-01-2025/1737906293371_8122914', '[]'::jsonb, true, 20),
  ('lynk-socmed-planner', 'Social Media Planner', 'Socmed Planner dengan tabel interaktif untuk merencanakan kalender konten, ide postingan, jadwal upload, dan evaluasi performa.', null, 'https://lynk.id/a/8563764841/KqRRERG', 'https://lynk.id/a/8563764841/KqRRERG/checkout', '', 'Special Edition', '', 'Spreadsheet', 'https://cdn.lynkid.my.id/products/27-07-2024/1722076144130_6119047', '[]'::jsonb, true, 21),
  ('lynk-personal-package-cat', 'Personal Package (Cat Edition)', 'Paket hemat edisi Cat berisi kumpulan template perencanaan keuangan dan tracker pribadi agar pengaturan hidup dan finansial makin teratur.', 99999, 'https://lynk.id/firdasf01/XqZrQ48', 'https://lynk.id/firdasf01/XqZrQ48/checkout', '', 'Special Edition', 'Paket Hemat', 'Spreadsheet Bundle', 'https://cdn.lynkid.my.id/products/27-01-2025/1737965928678_9996311', '[]'::jsonb, true, 22),
  ('lynk-personal-package-flower', 'Personal Package Flower Edition', 'Paket lengkap edisi Flower berisi template budgeting, pencatatan keuangan, dan tracker personal siap pakai dalam satu koleksi estetik.', 99000, 'https://lynk.id/firdasf01/ylZ562m', 'https://lynk.id/firdasf01/ylZ562m/checkout', '', 'Special Edition', 'Paket Hemat', 'Spreadsheet Bundle', 'https://cdn.lynkid.my.id/products/27-01-2025/1737966037587_3005889', '[]'::jsonb, true, 23),
  ('lynk-bundling-all-item', 'Bundling All Item', 'Semua template Excel Lovers dalam satu paket bundling lengkap dengan harga jauh lebih hemat dibandingkan membeli satuan.', 899000, 'https://lynk.id/firdasf01/gPyW5Qv', 'https://lynk.id/firdasf01/gPyW5Qv/checkout', '', 'Special Edition', 'Best Value', 'All Template Bundle', 'https://cdn.lynkid.my.id/products/26-01-2025/1737910667417_1869214', '[]'::jsonb, true, 24),
  ('prod-custom-spreadsheet-web', 'Custom Spreadsheet & Jasa Website Usaha', 'Layanan pembuatan spreadsheet custom sesuai kebutuhan operasional maupun website katalog/company profile lengkap dengan panel admin.', null, 'https://www.canva.com/design/DAGdUKGVPKU/3SULfZwTMJULy8YMH_yoDA/edit?utm_content=DAGdUKGVPKU&utm_campaign=designshare&utm_medium=link2&utm_source=sharebutton', 'https://www.canva.com/design/DAGdUKGVPKU/3SULfZwTMJULy8YMH_yoDA/edit?utm_content=DAGdUKGVPKU&utm_campaign=designshare&utm_medium=link2&utm_source=sharebutton', '', 'Layanan Custom', 'Custom Order', 'Custom Service', '', '[]'::jsonb, true, 25)
on conflict (id) do update set
  name = excluded.name,
  description = excluded.description,
  price = excluded.price,
  lynk_url = excluded.lynk_url,
  checkout_url = excluded.checkout_url,
  category = excluded.category,
  badge = excluded.badge,
  file_format = excluded.file_format,
  thumbnail_url = excluded.thumbnail_url,
  sort_order = excluded.sort_order,
  updated_at = now();

-- Segarkan schema cache PostgREST agar tabel langsung aktif
notify pgrst, 'reload schema';
