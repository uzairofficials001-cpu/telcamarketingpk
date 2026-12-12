import { PolicyLayout } from '../components/PolicyLayout';
import { siteConfig } from '../config/siteConfig';
import { useSeo } from '../hooks/useSeo';

export function CookiePolicyPage({ onBackHome }: { onBackHome: () => void }) {
  useSeo({
    title: 'Cookie Policy – Telca Marketing Pakistan',
    description:
      'Cookie and browser storage information for the Telca Marketing Pakistan website.',
    path: '/cookie-policy',
  });

  return (
    <PolicyLayout
      kicker="LEGAL & TRANSPARENCY"
      title="Cookie Policy"
      subtitle="How cookies and essential browser technologies are used on this website."
      lastUpdated="December 2026"
      onBackHome={onBackHome}
    >
      <div className="space-y-3">
        <h2 className="font-display text-xl font-bold text-[#F3EFE7]">1. What Cookies Are</h2>
        <p>
          Cookies are small text files stored by your web browser when you visit websites. They help
          pages load reliably and maintain security protections during form submissions.
        </p>
      </div>

      <div className="space-y-3">
        <h2 className="font-display text-xl font-bold text-[#F3EFE7]">2. How We Use Cookies</h2>
        <p>
          This website prioritizes minimal data collection. Essential browser mechanisms may be
          used strictly to support smooth navigation and protect inquiry forms against automated
          spam requests.
        </p>
      </div>

      <div className="space-y-3">
        <h2 className="font-display text-xl font-bold text-[#F3EFE7]">3. Contact</h2>
        <p>
          If you have questions about this Cookie Policy, please write to{' '}
          <a
            href={`mailto:${siteConfig.email}`}
            className="font-semibold text-[#C8F35B] underline underline-offset-2"
          >
            {siteConfig.email}
          </a>
          .
        </p>
      </div>
    </PolicyLayout>
  );
}
