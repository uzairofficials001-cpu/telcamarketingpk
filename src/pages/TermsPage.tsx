import { PolicyLayout } from '../components/PolicyLayout';
import { siteConfig } from '../config/siteConfig';
import { useSeo } from '../hooks/useSeo';

export function TermsPage({ onBackHome }: { onBackHome: () => void }) {
  useSeo({
    title: 'Terms & Conditions – Telca Marketing Pakistan',
    description:
      'Terms governing Meta Ads and Google Ads management services, advertising budgets, third-party platforms, and cancellations for Telca Marketing Pakistan.',
    path: '/terms-and-conditions',
  });

  return (
    <PolicyLayout
      kicker="LEGAL & TRANSPARENCY"
      title="Terms & Conditions"
      subtitle="Clear service terms covering campaign management scope, platform budgets, and disclosures."
      lastUpdated="December 2026"
      onBackHome={onBackHome}
    >
      <div className="space-y-3">
        <h2 className="font-display text-xl font-bold text-[#F3EFE7]">1. Scope of Services</h2>
        <p>
          Telca Marketing provides digital advertising strategy and campaign management services
          focused exclusively on Meta Ads (Facebook and Instagram) and Google Ads for businesses in
          Pakistan. Exact deliverables, timelines, and management fees in PKR are agreed in writing
          prior to commencement.
        </p>
      </div>

      <div className="space-y-3">
        <h2 className="font-display text-xl font-bold text-[#F3EFE7]">
          2. Separation of Management Fees &amp; Ad Spend
        </h2>
        <p>
          Advertising spend is separate from Telca Marketing&apos;s management fee and is paid
          directly towards the advertising platform (Meta or Google) via your own verified payment
          method. Telca Marketing does not fund client ad budgets, and Meta or Google advertising
          credits are not included in management fees.
        </p>
      </div>

      <div className="space-y-3">
        <h2 className="font-display text-xl font-bold text-[#F3EFE7]">3. No Guarantee of Results</h2>
        <p>
          Digital advertising outcomes are not guaranteed. Performance depends on your business,
          offer, pricing, market competition, audience, allocated budget, campaign execution,
          landing experience, and customer follow-up.
        </p>
      </div>

      <div className="space-y-3">
        <h2 className="font-display text-xl font-bold text-[#F3EFE7]">
          4. Third-Party Platform Policies
        </h2>
        <p>
          Meta Platforms and Google operate under independent advertising policies and enforcement
          systems outside Telca Marketing&apos;s control. Clients remain responsible for ensuring
          their products, services, and claims comply with applicable laws and platform policies.
        </p>
      </div>

      <div className="space-y-3">
        <h2 className="font-display text-xl font-bold text-[#F3EFE7]">5. Contact</h2>
        <p>
          Questions regarding these Terms &amp; Conditions may be directed to{' '}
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
