import { siteConfig } from '../config/siteConfig';

interface TelcaLogoProps {
  tone?: 'light' | 'dark';
  showTagline?: boolean;
  className?: string;
  logoUrl?: string;
  brandName?: string;
  slogan?: string;
}

export function TelcaLogo({
  tone = 'light',
  showTagline = false,
  className = '',
  logoUrl,
  brandName,
  slogan,
}: TelcaLogoProps) {
  const taglineColor = tone === 'light' ? 'text-[#C9B99B]' : 'text-[#54504A]';
  const resolvedLogo = logoUrl || siteConfig.logoImageUrl;
  const resolvedBrand = brandName || siteConfig.brandName;
  const resolvedSlogan = slogan || siteConfig.slogan;

  return (
    <span className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      <img
        src={resolvedLogo}
        alt={`${resolvedBrand} — ${resolvedSlogan}`}
        className="h-[21px] sm:h-[23px] w-auto max-w-[84px] object-contain select-none"
        referrerPolicy="no-referrer"
      />
      {showTagline && (
        <span className="flex flex-col leading-none">
          <span className={`text-[11px] font-semibold tracking-[0.12em] whitespace-nowrap ${taglineColor}`}>
            {resolvedSlogan}
          </span>
        </span>
      )}
    </span>
  );
}
