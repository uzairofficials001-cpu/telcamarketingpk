import { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';

interface PolicyLayoutProps {
  kicker: string;
  title: string;
  subtitle: string;
  lastUpdated: string;
  onBackHome: () => void;
  children: ReactNode;
}

export function PolicyLayout({
  kicker,
  title,
  subtitle,
  lastUpdated,
  onBackHome,
  children,
}: PolicyLayoutProps) {
  return (
    <div className="bg-[#0D0E10] pt-24 pb-20 text-[#F3EFE7]">
      <section className="border-b border-[#26292E] pb-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#C9B99B] transition-colors hover:text-[#C8F35B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Telca Marketing</span>
          </button>

          <p className="mt-6 font-mono-num text-xs font-semibold tracking-[0.2em] text-[#C8F35B]">
            {kicker}
          </p>
          <h1
            className="headline-balance mt-3 font-display font-bold tracking-tight text-[#F3EFE7]"
            style={{ fontSize: 'clamp(2rem, 3.6vw, 3rem)' }}
          >
            {title}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#CFCAC0]">{subtitle}</p>
          <p className="mt-4 font-mono-num text-xs text-[#9C978E]">
            Last updated: {lastUpdated}
          </p>
        </div>
      </section>

      <section className="pt-12">
        <div className="mx-auto max-w-4xl space-y-8 px-4 sm:px-6 lg:px-8 text-sm sm:text-base leading-relaxed text-[#CFCAC0]">
          {children}
        </div>
      </section>
    </div>
  );
}
