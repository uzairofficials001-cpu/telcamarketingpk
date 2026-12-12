import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { siteConfig } from '../config/siteConfig';

export function Preloader({ onComplete }: { onComplete?: () => void }) {
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isHome = (window.location.pathname.replace(/\/+$/, '') || '/') === '/';
    return !reduced && isHome;
  });

  const curtainRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const sloganRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (!visible) {
      onComplete?.();
      return;
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          setVisible(false);
          onComplete?.();
        },
      });

      tl.fromTo(
        titleRef.current,
        { y: 18, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.35, ease: 'power3.out' }
      )
        .fromTo(
          lineRef.current,
          { scaleX: 0 },
          { scaleX: 1, duration: 0.38, ease: 'power2.inOut' },
          '-=0.18'
        )
        .fromTo(
          sloganRef.current,
          { y: 8, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.28, ease: 'power2.out' },
          '-=0.22'
        )
        .to(curtainRef.current, {
          yPercent: -100,
          duration: 0.55,
          delay: 0.14,
          ease: 'power4.inOut',
        });
    }, curtainRef);

    return () => ctx.revert();
  }, [visible, onComplete]);

  if (!visible) return null;

  return (
    <div
      ref={curtainRef}
      aria-hidden="true"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#0D0E10] px-6 text-[#F3EFE7]"
    >
      <div className="w-full max-w-md text-center">
        <div
          ref={titleRef}
          className="mx-auto inline-flex items-center justify-center opacity-0"
        >
          <img
            src={siteConfig.logoImageUrl}
            alt={siteConfig.brandName}
            className="h-auto w-[156px] max-w-full object-contain drop-shadow-[0_0_1px_rgba(243,239,231,0.45)]"
          />
        </div>
        <div
          ref={lineRef}
          className="mx-auto my-5 h-px w-44 origin-left scale-x-0 bg-gradient-to-r from-[#C9B99B] to-[#C8F35B]"
        />
        <p
          ref={sloganRef}
          className="text-xs font-semibold tracking-[0.2em] text-[#C9B99B] opacity-0"
        >
          {siteConfig.slogan}
        </p>
      </div>
    </div>
  );
}
