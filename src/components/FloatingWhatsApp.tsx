import React, { useState } from 'react';
import { X } from 'lucide-react';
import { WhatsAppIcon } from './SocialIcons';
import { resolveWhatsAppUrl } from '../services/siteApi';

interface FloatingWhatsAppProps {
  whatsappUrl?: string;
  label?: string;
  brandName?: string;
  hidden?: boolean;
}

export const FloatingWhatsApp: React.FC<FloatingWhatsAppProps> = ({
  whatsappUrl,
  label,
  brandName = 'Excel Lovers',
  hidden = false,
}) => {
  const [hintDismissed, setHintDismissed] = useState(false);

  const greeting = `Halo ${brandName}, saya mau tanya seputar template & layanannya.`;
  const href = resolveWhatsAppUrl(whatsappUrl, greeting);

  if (!href || hidden) return null;

  const buttonLabel = label?.trim() || 'Chat WhatsApp';

  return (
    <div className="fixed bottom-5 right-5 z-30 flex items-center gap-3 sm:bottom-7 sm:right-7">
      {!hintDismissed ? (
        <div className="hidden sm:flex items-center gap-2.5 rounded-2xl border border-[#A7F3D0]/90 bg-white/95 py-2 pl-3.5 pr-2.5 text-xs shadow-[0_10px_28px_rgba(15,23,42,0.12)] backdrop-blur-md">
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#25D366] opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#25D366]" />
          </span>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-left leading-tight transition-colors hover:text-[#047857]"
          >
            <span className="block font-bold text-[#065F46]">{buttonLabel}</span>
            <span className="block text-[10px] text-slate-500">Konsultasi cepat via WA</span>
          </a>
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

      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={buttonLabel}
        title={`${buttonLabel} — Hubungi langsung via WhatsApp`}
        className="group relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#25D366] via-[#1EBE5D] to-[#128C7E] text-white ring-4 ring-white/95 shadow-[0_12px_30px_rgba(18,140,126,0.38)] transition-all duration-300 hover:-translate-y-1 hover:scale-105 hover:shadow-[0_16px_36px_rgba(18,140,126,0.48)] focus:outline-none focus:ring-[#25D366]/45"
      >
        <span className="absolute -inset-1 rounded-full bg-[#25D366]/20 blur-sm transition-opacity duration-300 group-hover:opacity-100 opacity-60 pointer-events-none" />
        <WhatsAppIcon className="relative h-7 w-7 shrink-0 text-white drop-shadow-xs" />
        <span
          className="absolute top-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-white bg-[#10B981]"
          aria-hidden="true"
        />
      </a>
    </div>
  );
};
