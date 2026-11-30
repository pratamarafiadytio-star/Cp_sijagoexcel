import React, { useEffect, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, ShieldCheck, User } from 'lucide-react';
import { UnauthorizedError, updateAdminConfig } from '../../services/siteApi';

interface DatabaseSettingsTabProps {
  ownerName: string;
  onRefresh: () => Promise<void>;
  onNotify: (message: string, type?: 'success' | 'error') => void;
  onAuthExpired: () => void;
}

export const DatabaseSettingsTab: React.FC<DatabaseSettingsTabProps> = ({
  ownerName,
  onRefresh,
  onNotify,
  onAuthExpired,
}) => {
  const [nameInput, setNameInput] = useState(ownerName);
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showNewPin, setShowNewPin] = useState(false);
  const [showConfirmPin, setShowConfirmPin] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setNameInput(ownerName);
  }, [ownerName]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNew = newPin.trim();
    const cleanConfirm = confirmPin.trim();

    if (cleanNew || cleanConfirm) {
      if (cleanNew.length < 4) {
        onNotify('Password / PIN baru minimal 4 karakter.', 'error');
        return;
      }
      if (cleanNew !== cleanConfirm) {
        onNotify('Konfirmasi password / PIN baru tidak cocok.', 'error');
        return;
      }
    }

    setSaving(true);
    try {
      await updateAdminConfig({
        ownerName: nameInput.trim() || ownerName,
        ...(cleanNew ? { newPin: cleanNew } : {}),
      });
      setNewPin('');
      setConfirmPin('');
      await onRefresh();
      onNotify(
        cleanNew
          ? 'Password / PIN baru tersimpan! Password lama sudah ditimpa — login berikutnya wajib memakai password baru.'
          : 'Nama pemilik berhasil diperbarui.',
      );
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        onAuthExpired();
        return;
      }
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan akun', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="rounded-3xl border border-[#F4CADA] bg-white p-6 sm:p-8 soft-plum-shadow">
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#F4CADA] bg-[#FFF0F5] text-[#99325A]">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h3 className="font-editorial text-xl font-bold text-[#3E2333]">
              Pengaturan Akun &amp; Password Baru
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#3E2333]/75">
              Ubah nama pemilik atau atur password / PIN baru untuk masuk ke Panel Admin.
              Begitu disimpan, password lama otomatis tertimpa dan tidak bisa dipakai lagi.
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="mt-6 space-y-5">
          <div>
            <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#99325A]">
              <User className="h-3.5 w-3.5" />
              <span>Nama Pemilik</span>
            </label>
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Nama pemilik website"
              className="mt-1.5 w-full rounded-2xl border border-[#F4CADA] bg-[#FFFAF9] px-4 py-2.5 text-sm text-[#3E2333] focus:border-[#BC3469] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F4CADA]"
            />
          </div>

          <div className="rounded-2xl border border-[#F4CADA]/80 bg-[#FFFAF9] p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#99325A]">
              <KeyRound className="h-4 w-4" />
              <span>Ganti Password / PIN Masuk</span>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#3E2333]/85">
                Password / PIN Baru
              </label>
              <div className="relative mt-1.5">
                <input
                  type={showNewPin ? 'text' : 'password'}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  placeholder="Ketik password / PIN baru (minimal 4 karakter)..."
                  autoComplete="new-password"
                  className="w-full rounded-2xl border border-[#F4CADA] bg-white px-4 py-2.5 pr-11 text-sm text-[#3E2333] focus:border-[#BC3469] focus:outline-none focus:ring-2 focus:ring-[#F4CADA]"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPin((prev) => !prev)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#3E2333]/45 hover:text-[#99325A]"
                  aria-label="Tampilkan atau sembunyikan password baru"
                >
                  {showNewPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#3E2333]/85">
                Ulangi Password / PIN Baru
              </label>
              <div className="relative mt-1.5">
                <input
                  type={showConfirmPin ? 'text' : 'password'}
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value)}
                  placeholder="Ketik ulang password / PIN baru..."
                  autoComplete="new-password"
                  className="w-full rounded-2xl border border-[#F4CADA] bg-white px-4 py-2.5 pr-11 text-sm text-[#3E2333] focus:border-[#BC3469] focus:outline-none focus:ring-2 focus:ring-[#F4CADA]"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPin((prev) => !prev)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#3E2333]/45 hover:text-[#99325A]"
                  aria-label="Tampilkan atau sembunyikan konfirmasi password"
                >
                  {showConfirmPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-[11px] text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span>
                Kosongkan kolom password jika hanya ingin mengubah nama. Jika diisi, password lama langsung tertimpa dan login berikutnya memakai password baru.
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#99325A] to-[#BC3469] px-6 py-3 text-sm font-semibold text-white shadow-md transition-opacity hover:opacity-95 disabled:opacity-60 sm:w-auto"
          >
            <KeyRound className="h-4 w-4" />
            <span>{saving ? 'Menyimpan...' : 'Simpan Password & Profil'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
