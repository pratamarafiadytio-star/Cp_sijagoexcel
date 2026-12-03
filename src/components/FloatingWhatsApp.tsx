import React, { useEffect, useRef, useState } from 'react';
import { Send, X } from 'lucide-react';
import { WhatsAppIcon } from './SocialIcons';
import { resolveWhatsAppUrl } from '../services/siteApi';

interface FloatingWhatsAppProps {
  whatsappUrl?: string;
  fallbackUrl?: string;
  label?: string;
  greeting?: string;
  brandName?: string;
  hidden?: boolean;
  openTrigger?: number;
}

export const FloatingWhatsApp: React.FC<FloatingWhatsAppProps> = ({
  whatsappUrl,
  fallbackUrl = '#masukan',
  label,
  greeting,
  brandName = 'Excel Lovers',
  hidden = false,
  openTrigger = 0,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [hintDismissed, setHintDismissed] = useState(false);
  const [customText, setCustomText] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);

  const defaultGreeting =
    greeting?.trim() ||
    `Halo ${brandName}! Saya mau tanya seputar template & layanan website-nya.`;
  const baseHref = resolveWhatsAppUrl(whatsappUrl);

  useEffect(() => {
    setCustomText('');
  }, [whatsappUrl, greeting]);

  useEffect(() => {
    if (openTrigger > 0) {
      setIsOpen(true);
    }
  }, [openTrigger]);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  if (hidden) return null;

  const hasDirectWhatsApp = Boolean(baseHref);
  const buttonLabel = label?.trim() || 'WhatsApp Admin';
  const sendMessageHref = hasDirectWhatsApp
    ? resolveWhatsAppUrl(whatsappUrl, customText.trim() || defaultGreeting)
    : '';

  const handleOpenChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (sendMessageHref) {
      window.open(sendMessageHref, '_blank', 'noopener,noreferrer');
      return;
    }
    setIsOpen(false);
    if (fallbackUrl.startsWith('#')) {
      document.getElementById(fallbackUrl.slice(1))?.scrollIntoView({ behavior: 'smooth' });
    } else if (fallbackUrl) {
      window.open(fallbackUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div
      ref={containerRef}
      className="fixed bottom-16 right-4 z-40 flex flex-col items-end gap-3 sm:right-7 md:bottom-[4.5rem]"
    >
      {/* Aesthetic Mini WhatsApp Chat Card */}
      {isOpen ? (
        <div
          className="w-[310px] sm:w-[335px] overflow-hidden rounded-3xl border border-[#A7F3D0]/80 bg-white shadow-[0_24px_60px_rgba(15,23,42,0.22)] transition-all duration-200 animate-fade-up"
          role="dialog"
          aria-label={buttonLabel}
        >
          {/* Header */}
          <div className="flex items-center justify-between bg-gradient-to-r from-[#075E54] via-[#0D7A6C] to-[#128C7E] px-4 py-3.5 text-white">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 ring-2 ring-white/25">
                <WhatsAppIcon className="h-5 w-5 text-white" />
                <span className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full border-2 border-[#0D7A6C] bg-[#34D399]" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold leading-tight">{buttonLabel}</p>
                <p className="mt-0.5 text-[11px] text-emerald-100/90">
                  Online • Konsultasi cepat
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Tutup widget WhatsApp"
              className="rounded-full p-1.5 text-white/80 transition-colors hover:bg-white/15 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Chat Canvas with Custom Admin Greeting */}
          <div className="bg-[#EFEAE2] bg-gradient-to-b from-[#ECE6DC] to-[#E5DDD5] p-4 space-y-3">
            <div className="max-w-[88%] rounded-2xl rounded-tl-sm bg-white px-3.5 py-2.5 text-xs leading-relaxed text-slate-700 shadow-xs">
              <p className="text-[10px] font-bold text-[#0E8A7C] mb-1">{brandName}</p>
              <p className="whitespace-pre-line">{defaultGreeting}</p>
              <span className="mt-1 block text-right text-[9px] text-slate-400">
                Balas langsung via WhatsApp
              </span>
            </div>
          </div>

          {/* Message Input + Send Button */}
          <form onSubmit={handleOpenChat} className="border-t border-slate-100 bg-white p-3 space-y-2.5">
            {hasDirectWhatsApp ? (
              <input
                type="text"
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                placeholder="Tulis pesan atau langsung klik Kirim..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#25D366] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#25D366]/20"
              />
            ) : (
              <p className="rounded-xl border border-emerald-100 bg-emerald-50/70 px-3 py-2 text-[11px] leading-relaxed text-emerald-900">
                Nomor WhatsApp sedang disiapkan. Kamu bisa langsung konsultasi lewat kontak resmi kami di bawah.
              </p>
            )}
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#25D366] to-[#128C7E] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:opacity-95 hover:shadow-md"
            >
              <WhatsAppIcon className="h-4 w-4 shrink-0" />
              <span>{hasDirectWhatsApp ? 'Kirim ke WhatsApp' : 'Hubungi Admin Sekarang'}</span>
              <Send className="h-3.5 w-3.5 shrink-0" />
            </button>
          </form>
        </div>
      ) : null}

      {/* Floating Pill + Circular Glossy Orb */}
      <div className="flex items-center gap-3">
        {!isOpen && !hintDismissed ? (
          <div className="hidden sm:flex items-center gap-2.5 rounded-2xl border border-[#A7F3D0]/90 bg-white py-2 pl-3.5 pr-2 text-xs shadow-[0_12px_30px_rgba(15,23,42,0.12)]">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#25D366] opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#25D366]" />
            </span>
            <button
              type="button"
              onClick={() => setIsOpen(true)}
              className="max-w-[190px] text-left leading-tight transition-colors hover:text-[#047857]"
            >
              <span className="block font-bold text-[#065F46]">{buttonLabel}</span>
              <span className="block truncate text-[10px] text-slate-500">
                {defaultGreeting}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setHintDismissed(true)}
              aria-label="Tutup pesan bantuan"
              className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label={isOpen ? 'Tutup chat WhatsApp' : buttonLabel}
          title={`${buttonLabel} — Chat WhatsApp`}
          className="group relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#25D366] via-[#1EBE5D] to-[#0E8A7C] text-white ring-4 ring-white/95 shadow-[0_14px_32px_rgba(18,140,126,0.4)] transition-all duration-300 hover:-translate-y-1 hover:scale-105 hover:shadow-[0_18px_40px_rgba(18,140,126,0.5)] focus:outline-none focus:ring-[#25D366]/45"
        >
          <span className="pointer-events-none absolute -inset-1 rounded-full bg-[#25D366]/25 blur-sm opacity-65 transition-opacity duration-300 group-hover:opacity-100" />
          {isOpen ? (
            <X className="relative h-6 w-6 shrink-0 text-white" />
          ) : (
            <WhatsAppIcon className="relative h-7 w-7 shrink-0 text-white drop-shadow-xs" />
          )}
          {!isOpen ? (
            <span
              className="absolute top-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-white bg-[#10B981]"
              aria-hidden="true"
            />
          ) : null}
        </button>
      </div>
    </div>
  );
};
