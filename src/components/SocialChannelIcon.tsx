import { Globe, MessageCircle } from 'lucide-react';

export const SOCIAL_ASSET_ICONS = {
  facebook: '/assets/aistudio/download__1__fa11f91e.png',
  whatsapp: '/assets/aistudio/download__2__d869ead5.png',
  linkedin: '/assets/aistudio/download__4__7835c4a2.png',
  instagram: '/assets/aistudio/download_6525f81d.jpg',
} as const;

interface SocialChannelIconProps {
  platform: string;
  iconKey?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function SocialChannelIcon({
  platform,
  iconKey,
  size = 'sm',
  className = '',
}: SocialChannelIconProps) {
  const key = (iconKey || platform || '').trim().toLowerCase();
  const dim =
    size === 'lg' ? 'h-7 w-7' : size === 'md' ? 'h-6 w-6' : 'h-5 w-5';

  if (key.includes('facebook') || key === 'fb') {
    return (
      <img
        src={SOCIAL_ASSET_ICONS.facebook}
        alt=""
        aria-hidden="true"
        className={`${dim} shrink-0 rounded-full object-contain select-none ${className}`}
      />
    );
  }

  if (key.includes('whatsapp') || key === 'wa') {
    return (
      <img
        src={SOCIAL_ASSET_ICONS.whatsapp}
        alt=""
        aria-hidden="true"
        className={`${dim} shrink-0 rounded-[6px] object-contain shadow-[0_1px_2px_rgba(0,0,0,0.22)] select-none ${className}`}
      />
    );
  }

  if (key.includes('linkedin') || key === 'li') {
    return (
      <img
        src={SOCIAL_ASSET_ICONS.linkedin}
        alt=""
        aria-hidden="true"
        className={`${dim} shrink-0 rounded-[4px] object-contain select-none ${className}`}
      />
    );
  }

  if (key.includes('instagram') || key === 'ig') {
    return (
      <span
        aria-hidden="true"
        className={`inline-flex ${dim} shrink-0 items-center justify-center overflow-hidden rounded-full ${className}`}
      >
        <img
          src={SOCIAL_ASSET_ICONS.instagram}
          alt=""
          className="h-full w-full scale-[1.14] object-cover select-none"
        />
      </span>
    );
  }

  if (key === 'message') {
    return <MessageCircle className={`${dim} shrink-0 ${className}`} aria-hidden="true" />;
  }

  return <Globe className={`${dim} shrink-0 text-[#C9B99B] ${className}`} aria-hidden="true" />;
}
