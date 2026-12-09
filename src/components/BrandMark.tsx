import { useState } from 'react';
import { getSafeLocalMediaUrl } from '../lib/format.ts';

interface BrandMarkProps {
  brandName: string;
  logoUrl?: string | null;
  logoAlt?: string;
  useUploadedLogo?: boolean;
  variant?: 'light' | 'dark';
  compact?: boolean;
}

export function BrandMark({
  brandName,
  logoUrl,
  logoAlt,
  useUploadedLogo = false,
  variant = 'dark',
  compact = false,
}: BrandMarkProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const safeLogo = useUploadedLogo ? getSafeLocalMediaUrl(logoUrl) : null;

  if (safeLogo && !imgFailed) {
    return (
      <span className="inline-flex items-center gap-3 whitespace-nowrap shrink-0">
        <img
          src={safeLogo}
          alt={logoAlt || brandName}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-9 w-auto max-w-[140px] object-contain"
        />
        <span
          className={`font-serif font-semibold tracking-tight whitespace-nowrap ${
            compact ? 'text-base sm:text-lg' : 'text-lg sm:text-xl'
          } ${variant === 'light' ? 'text-[#F8F7F2]' : 'text-[#091D50]'}`}
        >
          {brandName}
        </span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="30"
          height="30"
          rx="4"
          fill={variant === 'light' ? '#122966' : '#091D50'}
          stroke="#D6A83D"
          strokeWidth="1.25"
        />
        {/* Subtle dawn rays */}
        <path
          d="M16 5.5V7.5M9.5 8.5L11 10M22.5 8.5L21 10M7.5 14H9.5M22.5 14H24.5"
          stroke="#D6A83D"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        {/* Simple respectful cross */}
        <path
          d="M16 9.5V24M11.5 14H20.5"
          stroke="#F8F7F2"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      <span
        className={`font-serif font-bold tracking-[0.015em] whitespace-nowrap ${
          compact ? 'text-[17px] sm:text-lg' : 'text-lg sm:text-xl'
        } ${variant === 'light' ? 'text-[#F8F7F2]' : 'text-[#091D50]'}`}
      >
        {brandName}
      </span>
    </span>
  );
}
