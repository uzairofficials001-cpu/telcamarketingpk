import { PolicyLayout } from '../components/PolicyLayout';
import { siteConfig } from '../config/siteConfig';
import { useSeo } from '../hooks/useSeo';

export function PrivacyPolicyPage({ onBackHome }: { onBackHome: () => void }) {
  useSeo({
    title: 'Privacy Policy – Telca Marketing Pakistan',
    description:
      'Learn how Telca Marketing collects, uses, and protects consultation inquiry data for businesses in Pakistan.',
    path: '/privacy-policy',
  });

  return (
    <PolicyLayout
      kicker="LEGAL & TRANSPARENCY"
      title="Privacy Policy"
      subtitle="How Telca Marketing handles consultation inquiries and business contact details."
      lastUpdated="December 2026"
      onBackHome={onBackHome}
    >
      <div className="space-y-3">
        <h2 className="font-display text-xl font-bold text-[#F3EFE7]">1. Information We Collect</h2>
        <p>
          When you submit a consultation or inquiry request on the Telca Marketing Pakistan
          website, we collect the details you voluntarily provide, including your name, business
          name, industry, city, WhatsApp number, interested advertising service, and main marketing
          objective.
        </p>
      </div>

      <div className="space-y-3">
        <h2 className="font-display text-xl font-bold text-[#F3EFE7]">
          2. How We Use Your Information
        </h2>
        <p>
          We use your submitted information strictly to review your inquiry, communicate with you via
          WhatsApp or email regarding Meta Ads Management or Google Ads Management services, and
          prepare tailored scope recommendations. We do not sell, rent, or trade your contact
          information to third parties.
        </p>
      </div>

      <div className="space-y-3">
        <h2 className="font-display text-xl font-bold text-[#F3EFE7]">
          3. Advertising Platform Accounts
        </h2>
        <p>
          If you engage Telca Marketing to manage advertising campaigns, campaign data and billing
          credentials inside Meta Business Manager or Google Ads remain governed by Meta Platforms,
          Inc. and Google LLC privacy policies respectively. Clients maintain direct ownership of
          their advertising accounts and payment methods.
        </p>
      </div>

      <div className="space-y-3">
        <h2 className="font-display text-xl font-bold text-[#F3EFE7]">
          4. Your Rights &amp; Contact
        </h2>
        <p>
          You may request access to, correction of, or deletion of your submitted inquiry details at
          any time by emailing{' '}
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
