import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CloudUpload,
  Copy,
  Database,
  Download,
  KeyRound,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  type DatabaseHealthStatus,
  exportDatabase,
  fetchDatabaseHealth,
  fetchSqlSchema,
  importDatabase,
  resetDatabase,
  type StorageMode,
  syncLocalToSupabase,
  UnauthorizedError,
  updateAdminConfig,
} from '../../services/siteApi';

interface DatabaseSettingsTabProps {
  ownerName: string;
  storageMode: StorageMode;
  onRefresh: () => Promise<void>;
  onNotify: (message: string, type?: 'success' | 'error') => void;
  onAuthExpired: () => void;
}

export const DatabaseSettingsTab: React.FC<DatabaseSettingsTabProps> = ({
  ownerName,
  storageMode,
  onRefresh,
  onNotify,
  onAuthExpired,
}) => {
  const [nameInput, setNameInput] = useState(ownerName);
  const [newPin, setNewPin] = useState('');
  const [savingPin, setSavingPin] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [health, setHealth] = useState<DatabaseHealthStatus | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [syncingSupabase, setSyncingSupabase] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setNameInput(ownerName);
  }, [ownerName]);

  const loadHealth = useCallback(async () => {
    setCheckingHealth(true);
    try {
      const status = await fetchDatabaseHealth();
      setHealth(status);
    } catch {
      // ignore offline
    } finally {
      setCheckingHealth(false);
    }
  }, []);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  const handleError = (err: unknown, fallback: string) => {
    if (err instanceof UnauthorizedError) {
      onAuthExpired();
      return;
    }
    onNotify(err instanceof Error ? err.message : fallback, 'error');
  };

  const handleCopySchema = async () => {
    try {
      const { sql } = await fetchSqlSchema();
      await navigator.clipboard.writeText(sql);
      onNotify('Isi file database/schema.sql disalin! Tinggal paste & Run di Supabase SQL Editor.');
    } catch (err) {
      handleError(err, 'Gagal menyalin schema SQL');
    }
  };

  const handleDownloadSchema = async () => {
    try {
      const { sql } = await fetchSqlSchema();
      const blob = new Blob([sql], { type: 'application/sql' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'schema.sql';
      a.click();
      URL.revokeObjectURL(url);
      onNotify('File schema.sql berhasil diunduh.');
    } catch (err) {
      handleError(err, 'Gagal mengunduh schema.sql');
    }
  };

  const handleSyncSupabase = async () => {
    setSyncingSupabase(true);
    try {
      const res = await syncLocalToSupabase();
      await loadHealth();
      await onRefresh();
      onNotify(res.message);
    } catch (err) {
      handleError(err, 'Gagal menyinkronkan ke Supabase');
    } finally {
      setSyncingSupabase(false);
    }
  };

  const handleSaveAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPin(true);
    try {
      await updateAdminConfig({
        ownerName: nameInput.trim() || ownerName,
        ...(newPin.trim() ? { newPin: newPin.trim() } : {}),
      });
      setNewPin('');
      await onRefresh();
      onNotify('Profil pemilik dan PIN akses berhasil diperbarui.');
    } catch (err) {
      handleError(err, 'Gagal memperbarui akses pemilik');
    } finally {
      setSavingPin(false);
    }
  };

  const handleExport = async () => {
    try {
      const data = await exportDatabase();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `excel-lovers-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      onNotify('File backup JSON berhasil diunduh.');
    } catch (err) {
      handleError(err, 'Gagal mengekspor data');
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await importDatabase(parsed);
      await onRefresh();
      onNotify('Data dari file backup berhasil dipulihkan.');
    } catch (err) {
      handleError(err, 'File backup JSON tidak valid.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleReset = async () => {
    try {
      await resetDatabase();
      await onRefresh();
      setConfirmReset(false);
      onNotify('Data etalase dan profil dikembalikan ke template awal.');
    } catch (err) {
      handleError(err, 'Gagal mereset database');
    }
  };

  const isSupabaseActive = health?.driver === 'supabase' && health?.schemaReady;
  const isWaitingSchema = health?.supabaseConfigured && !health?.schemaReady;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Database Readiness Card */}
      <div className="rounded-3xl border border-[#F4CADA] bg-white p-6 sm:p-8 soft-plum-shadow">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#F4CADA] bg-[#FFF0F5] text-[#BC3469]">
              <Database className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-editorial text-xl font-bold text-[#3E2333]">
                Koneksi Supabase &amp; Penyimpanan
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#3E2333]/75">
                API Supabase sudah disambungkan via server. Upload <span className="font-formula">database/schema.sql</span> ke Supabase SQL Editor untuk mengaktifkan penyimpanan cloud penuh.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={loadHealth}
            disabled={checkingHealth}
            className="rounded-full border border-[#F4CADA] bg-[#FFF4F8] p-2 text-[#99325A] hover:bg-[#F4CADA]/60"
            title="Cek ulang koneksi database"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${checkingHealth ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="mt-5 space-y-2.5 rounded-2xl border border-[#F4CADA] bg-[#FFF4F8] p-4 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-[#3E2333]/75">Status Koneksi</span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-semibold ${
                isSupabaseActive
                  ? 'border-[#99E2D8] bg-[#ECFDF5] text-[#047857]'
                  : isWaitingSchema
                    ? 'border-amber-200 bg-amber-50 text-amber-800'
                    : 'border-[#F4CADA] bg-white text-[#99325A]'
              }`}
            >
              {isSupabaseActive ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" />
              ) : isWaitingSchema ? (
                <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5 text-[#BC3469]" />
              )}
              {health
                ? health.storage
                : storageMode === 'api'
                  ? 'Memeriksa API...'
                  : 'Browser Offline Cache'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-medium text-[#3E2333]/75">File Skema SQL</span>
            <span className="font-formula text-[#BC3469]">database/schema.sql</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-medium text-[#3E2333]/75">URL Panel Admin</span>
            <span className="font-formula text-[#3E2333]">/admin atau /kelola</span>
          </div>
        </div>

        {health?.message ? (
          <p className="mt-3 rounded-2xl border border-[#F4CADA] bg-[#FFFAF9] px-3.5 py-2.5 text-xs text-[#3E2333]/85">
            {health.message}
          </p>
        ) : null}

        {/* Supabase Schema & Sync Actions */}
        <div className="mt-5 space-y-3 rounded-2xl border border-[#99E2D8] bg-[#F2FBF9] p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-[#0E8A7C]">
            Skema Supabase &amp; Sinkronisasi
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopySchema}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#99E2D8] bg-white px-3.5 py-2 text-xs font-semibold text-[#0E8A7C] hover:bg-[#E6F7F5]"
            >
              <Copy className="h-3.5 w-3.5" />
              Salin SQL Schema
            </button>
            <button
              type="button"
              onClick={handleDownloadSchema}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#99E2D8] bg-white px-3.5 py-2 text-xs font-semibold text-[#0E8A7C] hover:bg-[#E6F7F5]"
            >
              <Download className="h-3.5 w-3.5" />
              Unduh schema.sql
            </button>
            <button
              type="button"
              disabled={syncingSupabase}
              onClick={handleSyncSupabase}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0E8A7C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B6E63] disabled:opacity-60"
            >
              <CloudUpload className="h-3.5 w-3.5" />
              <span>{syncingSupabase ? 'Menyinkronkan...' : 'Sinkron Data Lokal ke Supabase'}</span>
            </button>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          <p className="text-xs font-bold uppercase tracking-wide text-[#99325A]">
            Cadangkan &amp; Pulihkan Data JSON
          </p>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 rounded-full bg-[#99325A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#BC3469]"
            >
              <Download className="h-3.5 w-3.5" />
              Unduh Backup JSON
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-full border border-[#F4CADA] bg-[#FFF4F8] px-4 py-2.5 text-xs font-semibold text-[#99325A] hover:bg-[#F4CADA]/60"
            >
              <Upload className="h-3.5 w-3.5" />
              Muat File Backup
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-white px-4 py-2.5 text-xs font-semibold text-red-600 hover:bg-red-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Bawaan
              </button>
            ) : (
              <div className="flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3 py-1.5">
                <span className="text-xs font-semibold text-red-700">Yakin reset?</span>
                <button
                  type="button"
                  onClick={handleReset}
                  className="rounded-full bg-red-600 px-3 py-1 text-[11px] font-semibold text-white"
                >
                  Ya
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-[#3E2333]"
                >
                  Batal
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Owner Access & PIN Card */}
      <form
        onSubmit={handleSaveAdmin}
        className="rounded-3xl border border-[#F4CADA] bg-white p-6 sm:p-8 soft-plum-shadow"
      >
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#F4CADA] bg-[#FFF0F5] text-[#BC3469]">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h3 className="font-editorial text-xl font-bold text-[#3E2333]">
              Profil Pemilik &amp; PIN Panel Admin
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#3E2333]/75">
              Ubah nama pemilik dan PIN masuk agar pengelolaan konten publik tetap aman.
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-[#99325A]">
              Nama Pemilik
            </label>
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Firda"
              className="mt-1.5 w-full rounded-2xl border border-[#F4CADA] bg-[#FFFAF9] px-4 py-3 text-sm text-[#3E2333] focus:border-[#BC3469] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F4CADA]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-[#99325A]">
              PIN Baru (Kosongkan jika tidak ingin diganti)
            </label>
            <div className="relative mt-1.5">
              <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#99325A]/60" />
              <input
                type="password"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                placeholder="PIN baru..."
                className="w-full rounded-2xl border border-[#F4CADA] bg-[#FFFAF9] py-3 pl-10 pr-4 text-sm text-[#3E2333] focus:border-[#BC3469] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F4CADA]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingPin}
            className="inline-flex items-center gap-2 rounded-full bg-[#99325A] px-6 py-3 text-xs font-semibold text-white shadow-sm hover:bg-[#BC3469] disabled:opacity-60"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>{savingPin ? 'Menyimpan...' : 'Simpan Pengaturan Pemilik'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
