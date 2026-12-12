export type PricingCategory = 'meta' | 'google' | 'bundle';
export type PackageTier = 'starter' | 'growth' | 'scale' | 'custom';

export interface DeliverableItem {
  title: string;
  plainExplanation: string;
}

export interface ComparisonAttributes {
  monthlyFee: string;
  campaignScope: string;
  audienceResearch: string;
  campaignStrategy: string;
  adCopywriting: string;
  creativeTesting: string;
  retargetingApproach: string;
  optimizationFrequency: string;
  reporting: string;
  strategicReviews: string;
}

export interface PricingPackageItem {
  id: string;
  category: PricingCategory;
  tier: PackageTier;
  name: string;
  shortName: string;
  platformLabel: string;
  monthlyFeeDisplay: string;
  originalCombinedFeeDisplay?: string;
  discountNote?: string;
  positioning: string;
  overviewParagraph: string;
  suitableFor: string;
  whoShouldChooseExample: string;
  whyChooseCopy: string;
  deliverables: DeliverableItem[];
  highlights: string[];
  ctaChooseLabel: string;
  whatsappChooseMessage: string;
  whatsappDiscussMessage: string;
  comparison?: ComparisonAttributes;
}

export const PRICING_CLARIFICATION_HEADLINE =
  'Management fee and advertising budget are separate.';

export const PRICING_CLARIFICATION_BODY =
  'Your monthly package covers the agreed advertising management services. The advertising budget is paid separately by you directly to Meta or Google.';

export const PRICING_CLARIFICATION_POINTS: string[] = [
  'Package scope is defined before work begins.',
  'Campaign count refers to active managed campaigns, not guaranteed results.',
  'Additional work outside the package scope requires prior discussion.',
  'Actual advertising performance depends on the business, offer, competition, audience, budget, campaign execution and customer follow-up.',
  'No guaranteed number of leads, customers, sales or ROAS is promised.',
];

export const PACKAGE_NOT_INCLUDED: string[] = [
  'Advertising budget is separate.',
  'Client pays Meta or Google directly for ad spend.',
  'Website development is not included unless separately agreed.',
  'Landing page development is not included unless separately agreed.',
  'Professional video production and photography are not automatically included.',
  'Additional creative production or other out-of-scope work may require a separate quote.',
  'Taxes, where applicable, are separate.',
];

export const PACKAGE_BUSINESS_BENEFITS: string[] = [
  'More structured advertising aligned with real business goals.',
  'Better audience relevance across Pakistan markets.',
  'Clearer campaign objectives rather than unguided boosts.',
  'Better visibility into campaign performance and budget use.',
  'Ongoing optimization based on active campaign data.',
  'More informed advertising decisions over time.',
];

export const metaAdsPackages: PricingPackageItem[] = [
  {
    id: 'meta-starter',
    category: 'meta',
    tier: 'starter',
    name: 'Meta Ads Starter',
    shortName: 'Starter',
    platformLabel: 'Meta Ads · Facebook & Instagram',
    monthlyFeeDisplay: 'PKR 25,000 / month',
    positioning:
      'A structured starting point for businesses beginning or organizing their Meta advertising.',
    overviewParagraph:
      'Meta Ads Starter gives Pakistani small and local businesses a clean, disciplined entry into Facebook and Instagram advertising. Instead of boosting posts randomly, your campaigns are set up around clear objectives, researched local audiences, and structured weekly monitoring.',
    suitableFor:
      'Small and local businesses that want to start advertising on Facebook and Instagram with a focused campaign structure.',
    whoShouldChooseExample:
      'A local clinic, salon, academy, or single-location service business that wants to begin with a focused Facebook and Instagram advertising approach.',
    whyChooseCopy:
      'Choose Starter when you need dependable campaign setup, clean copywriting, and consistent weekly oversight without paying for multi-funnel complexity you do not yet need.',
    highlights: [
      'Up to 2 active campaigns',
      'Basic campaign strategy & audience research',
      'Ad copywriting & basic creative direction',
      'Weekly monitoring & monthly performance report',
    ],
    deliverables: [
      {
        title: 'Initial business and advertising requirements discussion',
        plainExplanation:
          'We review what you sell, your target cities in Pakistan, and how prospects contact you.',
      },
      {
        title: 'Basic campaign strategy',
        plainExplanation:
          'Choosing the right Meta campaign objective (such as WhatsApp inquiries or lead forms) for your primary offer.',
      },
      {
        title: 'Audience research',
        plainExplanation:
          'Identifying relevant demographics, locations, and interest segments likely to need your service.',
      },
      {
        title: 'Campaign setup',
        plainExplanation:
          'Building your campaigns, ad sets, and placements cleanly inside your Meta Ads account.',
      },
      {
        title: 'Up to 2 active campaigns',
        plainExplanation:
          'Managing up to two focused active campaigns at a time within the agreed monthly scope.',
      },
      {
        title: 'Ad copywriting for agreed campaigns',
        plainExplanation:
          'Writing clear headlines and primary ad text tailored to your audience.',
      },
      {
        title: 'Campaign and audience configuration',
        plainExplanation:
          'Setting geographic boundaries, placements, and budget distribution properly.',
      },
      {
        title: 'Basic creative direction using client-provided assets',
        plainExplanation:
          'Guidance on how to frame your existing photos, videos, or graphics for Meta feeds and Stories.',
      },
      {
        title: 'Weekly campaign monitoring',
        plainExplanation:
          'Checking spend pacing, ad delivery, and inquiry activity every week.',
      },
      {
        title: 'Basic performance optimization',
        plainExplanation:
          'Pausing underperforming ad elements and shifting attention toward stronger combinations.',
      },
      {
        title: 'Monthly performance report',
        plainExplanation:
          'A clear end-of-month summary showing campaign activity, spend, and results observed.',
      },
    ],
    ctaChooseLabel: 'Choose This Package',
    whatsappChooseMessage:
      "Hi Telca Marketing! I'm interested in the Meta Ads Starter Package at PKR 25,000/month. I'd like to discuss my business requirements.",
    whatsappDiscussMessage:
      "Hi Telca Marketing! I'd like to discuss whether the Meta Ads Starter Package (PKR 25,000/month) fits my business goals.",
    comparison: {
      monthlyFee: 'PKR 25,000 / month',
      campaignScope: 'Up to 2 active campaigns',
      audienceResearch: 'Audience research',
      campaignStrategy: 'Basic campaign strategy',
      adCopywriting: 'Ad copywriting for agreed campaigns',
      creativeTesting: 'Basic creative direction (client assets)',
      retargetingApproach: 'Not included in Starter',
      optimizationFrequency: 'Weekly monitoring · Basic optimization',
      reporting: 'Monthly performance report',
      strategicReviews: 'Initial requirements discussion',
    },
  },
  {
    id: 'meta-growth',
    category: 'meta',
    tier: 'growth',
    name: 'Meta Ads Growth',
    shortName: 'Growth',
    platformLabel: 'Meta Ads · Facebook & Instagram',
    monthlyFeeDisplay: 'PKR 45,000 / month',
    positioning:
      'For businesses that need a more developed campaign strategy and ongoing optimization.',
    overviewParagraph:
      'Meta Ads Growth is built for Pakistani businesses ready to move beyond basic campaigns. With up to 4 active campaigns, structured creative testing, multiple audience segments, and retargeting where audience volume permits, it introduces disciplined iteration and monthly strategic reviews.',
    suitableFor:
      'Businesses that already advertise or want to expand their campaigns with more structured testing and optimization.',
    whoShouldChooseExample:
      'A growing dental or aesthetic clinic, e-commerce brand, real estate team, or service provider already running ads or planning to expand campaign activity.',
    whyChooseCopy:
      'Growth balances focused creative testing, multi-audience segmentation, and retargeting support—making it practical for businesses seeking deeper optimization and actionable monthly reviews.',
    highlights: [
      'Everything in Starter + up to 4 active campaigns',
      'Multiple audience segments & retargeting strategy',
      'Campaign & creative testing with detailed copy variations',
      'Monthly strategy review & practical recommendations',
    ],
    deliverables: [
      {
        title: 'Everything in Starter',
        plainExplanation:
          'Includes full campaign setup, foundational configuration, and weekly monitoring.',
      },
      {
        title: 'More detailed audience research',
        plainExplanation:
          'Deeper segmentation across buyer intent layers, geographies, and interest clusters.',
      },
      {
        title: 'Up to 4 active campaigns',
        plainExplanation:
          'Managing up to four concurrent campaigns across prospecting and follow-up stages.',
      },
      {
        title: 'Multiple audience segments',
        plainExplanation:
          'Testing distinct customer groups separately so performance insights stay clear.',
      },
      {
        title: 'Campaign and creative testing strategy',
        plainExplanation:
          'Structured comparison of ad hooks, formats, and messaging angles.',
      },
      {
        title: 'Retargeting strategy where sufficient audience data is available',
        plainExplanation:
          'Re-engaging people who previously interacted with your page, video, or website when audience size allows.',
      },
      {
        title: 'More detailed ad copy variations',
        plainExplanation:
          'Writing multiple angle-tested variations to speak to different customer motivations.',
      },
      {
        title: 'Campaign optimization',
        plainExplanation:
          'Active refinement of audiences, placements, and ad variations based on observed data.',
      },
      {
        title: 'Regular performance monitoring',
        plainExplanation:
          'Consistent tracking of campaign delivery, cost per inquiry trends, and ad fatigue.',
      },
      {
        title: 'Monthly strategy review',
        plainExplanation:
          'A dedicated monthly review of what the data shows and how to shape the next cycle.',
      },
      {
        title: 'Performance reporting with practical recommendations',
        plainExplanation:
          'Clear reporting paired with concrete suggestions for creative, offer, or audience improvements.',
      },
    ],
    ctaChooseLabel: 'Choose This Package',
    whatsappChooseMessage:
      "Hi Telca Marketing! I'm interested in the Meta Ads Growth Package at PKR 45,000/month. I'd like to discuss my business requirements.",
    whatsappDiscussMessage:
      "Hi Telca Marketing! I'd like to discuss the Meta Ads Growth Package (PKR 45,000/month) and how it could fit my business.",
    comparison: {
      monthlyFee: 'PKR 45,000 / month',
      campaignScope: 'Up to 4 active campaigns',
      audienceResearch: 'More detailed audience research · Multiple segments',
      campaignStrategy: 'Developed strategy + creative testing plan',
      adCopywriting: 'More detailed ad copy variations',
      creativeTesting: 'Campaign & creative testing strategy',
      retargetingApproach: 'Retargeting where sufficient data exists',
      optimizationFrequency: 'Regular monitoring · Active optimization',
      reporting: 'Reporting with practical recommendations',
      strategicReviews: 'Monthly strategy review',
    },
  },
  {
    id: 'meta-scale',
    category: 'meta',
    tier: 'scale',
    name: 'Meta Ads Scale',
    shortName: 'Scale',
    platformLabel: 'Meta Ads · Facebook & Instagram',
    monthlyFeeDisplay: 'PKR 75,000 / month',
    positioning: 'For businesses managing more complex advertising requirements.',
    overviewParagraph:
      'Meta Ads Scale supports businesses running multiple services, offers, or city locations across Pakistan. With up to 6 active campaigns, conversion tracking review, deeper audience analysis, and more frequent optimization, it delivers comprehensive Meta Ads oversight.',
    suitableFor:
      'Businesses with multiple services, locations or offers and a need for a more comprehensive Meta Ads management approach.',
    whoShouldChooseExample:
      'Multi-branch clinics, multi-project real estate developers, solar providers, or e-commerce brands managing several offers simultaneously.',
    whyChooseCopy:
      'Scale provides the campaign bandwidth, conversion tracking review, and deeper analytical attention needed when several offers and audiences run side by side.',
    highlights: [
      'Everything in Growth + up to 6 active campaigns',
      'Advanced planning for multiple offers & locations',
      'Extensive creative testing & advanced retargeting',
      'Conversion tracking review & deeper analysis',
    ],
    deliverables: [
      {
        title: 'Everything in Growth',
        plainExplanation:
          'Includes all Growth audience segmentation, testing, and monthly reporting foundations.',
      },
      {
        title: 'Advanced campaign planning',
        plainExplanation:
          'Coordinating multiple offers, cities, or product lines without audience overlap.',
      },
      {
        title: 'Up to 6 active campaigns',
        plainExplanation:
          'Running up to six active campaigns tailored to distinct services, funnels, or regions.',
      },
      {
        title: 'Multiple offers, services or audience segments',
        plainExplanation:
          'Dedicated campaign structure for businesses promoting more than one core offer.',
      },
      {
        title: 'More extensive creative testing strategy',
        plainExplanation:
          'Broader structured testing across creative formats, angles, and audience layers.',
      },
      {
        title: 'Advanced retargeting planning where technically and practically suitable',
        plainExplanation:
          'Multi-stage follow-up messaging tailored to user engagement depth where data supports it.',
      },
      {
        title: 'Deeper audience and campaign analysis',
        plainExplanation:
          'Closer breakdown of segment-level response to guide budget allocation decisions.',
      },
      {
        title: 'More frequent optimization',
        plainExplanation:
          'Closer monitoring and tighter adjustment cadence across active campaigns.',
      },
      {
        title: 'Conversion tracking review',
        plainExplanation:
          'Checking Pixel / conversion event configuration so campaign signals remain accurate.',
      },
      {
        title: 'Detailed performance reporting',
        plainExplanation:
          'Comprehensive campaign-by-campaign breakdown aligned with your business divisions.',
      },
      {
        title: 'Strategic performance review and next-step recommendations',
        plainExplanation:
          'Executive review connecting campaign trends to upcoming commercial priorities.',
      },
    ],
    ctaChooseLabel: 'Choose This Package',
    whatsappChooseMessage:
      "Hi Telca Marketing! I'm interested in the Meta Ads Scale Package at PKR 75,000/month. I'd like to discuss my business requirements.",
    whatsappDiscussMessage:
      "Hi Telca Marketing! I'd like to discuss the Meta Ads Scale Package (PKR 75,000/month) for our multiple offers/locations.",
    comparison: {
      monthlyFee: 'PKR 75,000 / month',
      campaignScope: 'Up to 6 active campaigns · Multiple offers/locations',
      audienceResearch: 'Deeper audience & multi-segment analysis',
      campaignStrategy: 'Advanced campaign planning',
      adCopywriting: 'Multi-offer copy & angle variations',
      creativeTesting: 'More extensive creative testing strategy',
      retargetingApproach: 'Advanced retargeting planning where suitable',
      optimizationFrequency: 'More frequent optimization',
      reporting: 'Detailed performance reporting',
      strategicReviews: 'Strategic review + conversion tracking review',
    },
  },
  {
    id: 'meta-custom',
    category: 'meta',
    tier: 'custom',
    name: 'Meta Ads Custom',
    shortName: 'Custom',
    platformLabel: 'Meta Ads · Bespoke Scope',
    monthlyFeeDisplay: 'Individual Pricing',
    positioning: 'Advertising management designed around specific business requirements.',
    overviewParagraph:
      'When your business operates across multiple cities, manages large product catalogs, or requires bespoke reporting and campaign architecture beyond 6 campaigns, we scope a Custom Meta Ads plan tailored directly to the actual workload.',
    suitableFor:
      'Businesses with multi-location operations, complex structures, or requirements outside standard package scope.',
    whoShouldChooseExample:
      'National brands, multi-city franchises, or high-volume advertisers needing bespoke Meta Ads structures and reporting.',
    whyChooseCopy:
      'Final pricing depends strictly on actual scope and workload agreed upfront—so you only pay for the management capacity your business genuinely requires.',
    highlights: [
      'Multiple locations & larger campaign structures',
      'Complex audience segmentation across divisions',
      'Additional reporting & bespoke strategy',
      'Final price depends on actual scope and workload',
    ],
    deliverables: [
      {
        title: 'Multiple locations',
        plainExplanation: 'Coordinated regional targeting across multiple Pakistani cities or branches.',
      },
      {
        title: 'Larger campaign structures',
        plainExplanation: 'Managing beyond 6 active campaigns tailored to complex business lines.',
      },
      {
        title: 'Complex audience segmentation',
        plainExplanation: 'Granular audience architecture across product tiers or buyer personas.',
      },
      {
        title: 'Multiple products or services',
        plainExplanation: 'Separate messaging and tracking per division or catalog category.',
      },
      {
        title: 'Advanced campaign management',
        plainExplanation: 'Custom optimization cadence matching higher campaign complexity.',
      },
      {
        title: 'Additional reporting requirements',
        plainExplanation: 'Tailored reporting views aligned with your internal stakeholders.',
      },
      {
        title: 'Bespoke advertising strategy',
        plainExplanation: 'End-to-end Meta Ads planning built specifically around your requirements.',
      },
    ],
    ctaChooseLabel: 'Discuss a Custom Meta Ads Plan',
    whatsappChooseMessage:
      "Hi Telca Marketing! I'd like to discuss a Custom Meta Ads Plan tailored to my business requirements.",
    whatsappDiscussMessage:
      "Hi Telca Marketing! I'd like to discuss a Custom Meta Ads Plan and share our scope details.",
  },
];

export const googleAdsPackages: PricingPackageItem[] = [
  {
    id: 'google-starter',
    category: 'google',
    tier: 'starter',
    name: 'Google Ads Starter',
    shortName: 'Starter',
    platformLabel: 'Google Ads · Search Intent',
    monthlyFeeDisplay: 'PKR 30,000 / month',
    positioning:
      'A focused Google Search advertising setup for businesses that want to reach people actively searching for their services.',
    overviewParagraph:
      'Google Ads Starter establishes a clean, intent-focused Google Search presence for local service providers and smaller businesses in Pakistan. We research relevant buyer keywords, write clear search ad copy, filter out obvious irrelevant terms, and monitor bids and budgets weekly.',
    suitableFor:
      'Local service businesses and smaller companies beginning with Google Search advertising.',
    whoShouldChooseExample:
      'A dental clinic, local consultant, repair service, or specialized firm wanting to appear when local customers search Google.',
    whyChooseCopy:
      'Starter avoids bloated keyword lists that waste budget—focusing instead on tightly structured search campaigns with weekly monitoring.',
    highlights: [
      'Up to 2 active Search campaigns',
      'Keyword research & search intent analysis',
      'Search ad copywriting & negative keywords',
      'Weekly monitoring & monthly report',
    ],
    deliverables: [
      {
        title: 'Initial business and advertising requirements discussion',
        plainExplanation:
          'Understanding your priority services, target cities, and what defines a genuine customer inquiry.',
      },
      {
        title: 'Keyword research',
        plainExplanation:
          'Finding the actual search terms Pakistani buyers type when looking for your service.',
      },
      {
        title: 'Search intent analysis',
        plainExplanation:
          'Separating commercial buyer searches from informational or job-seeker queries.',
      },
      {
        title: 'Basic campaign strategy',
        plainExplanation:
          'Structuring budget and geographic focus around your most important search opportunities.',
      },
      {
        title: 'Google Search campaign setup',
        plainExplanation:
          'Building clean search campaigns and ad groups directly inside your Google Ads account.',
      },
      {
        title: 'Up to 2 active campaigns',
        plainExplanation:
          'Managing up to two focused Google Search campaigns within the agreed scope.',
      },
      {
        title: 'Search ad copywriting',
        plainExplanation:
          'Writing relevant responsive search headlines and descriptions matching user queries.',
      },
      {
        title: 'Basic keyword and negative keyword management',
        plainExplanation:
          'Adding exclusions so your ads do not appear for clearly unrelated searches.',
      },
      {
        title: 'Location and audience configuration where appropriate',
        plainExplanation:
          'Restricting delivery to relevant cities or service zones in Pakistan.',
      },
      {
        title: 'Weekly campaign monitoring',
        plainExplanation:
          'Reviewing search spend, impressions, and click activity every week.',
      },
      {
        title: 'Basic bid and budget optimization',
        plainExplanation:
          'Adjusting daily pacing and keyword bids based on early campaign performance.',
      },
      {
        title: 'Monthly performance report',
        plainExplanation:
          'Clear monthly summary covering search clicks, inquiries tracked, and spend.',
      },
    ],
    ctaChooseLabel: 'Choose This Package',
    whatsappChooseMessage:
      "Hi Telca Marketing! I'm interested in the Google Ads Starter Package at PKR 30,000/month. I'd like to discuss my business requirements.",
    whatsappDiscussMessage:
      "Hi Telca Marketing! I'd like to discuss whether the Google Ads Starter Package (PKR 30,000/month) fits my business.",
    comparison: {
      monthlyFee: 'PKR 30,000 / month',
      campaignScope: 'Up to 2 active Search campaigns',
      audienceResearch: 'Search intent analysis · Location setup',
      campaignStrategy: 'Basic Search campaign strategy',
      adCopywriting: 'Search ad copywriting',
      creativeTesting: 'Core responsive Search ad copy',
      retargetingApproach: 'Not included (Search-focused)',
      optimizationFrequency: 'Weekly monitoring · Basic bid/budget optimization',
      reporting: 'Monthly performance report',
      strategicReviews: 'Initial requirements discussion',
    },
  },
  {
    id: 'google-growth',
    category: 'google',
    tier: 'growth',
    name: 'Google Ads Growth',
    shortName: 'Growth',
    platformLabel: 'Google Ads · Search Intent',
    monthlyFeeDisplay: 'PKR 50,000 / month',
    positioning:
      'For businesses that want more structured search campaigns and ongoing performance improvements.',
    overviewParagraph:
      'Google Ads Growth expands your search coverage across up to 4 active campaigns with tighter keyword segmentation, active search term analysis, ongoing negative keyword refinement, conversion tracking review, and monthly strategic recommendations.',
    suitableFor:
      'Businesses advertising multiple services or targeting different customer search requirements.',
    whoShouldChooseExample:
      'A visa consultancy, solar energy provider, clinic with multiple treatments, or real estate firm targeting varied search intents.',
    whyChooseCopy:
      'Growth gives multiple service lines their own dedicated keyword groups and ad variations—improving relevance and keeping wasted search clicks low.',
    highlights: [
      'Everything in Starter + up to 4 active campaigns',
      'Expanded keyword segmentation & search term analysis',
      'Conversion tracking review & ad copy variations',
      'Monthly strategy review & recommendations',
    ],
    deliverables: [
      {
        title: 'Everything in Starter',
        plainExplanation:
          'Includes full Search setup, location configuration, and foundational monitoring.',
      },
      {
        title: 'Expanded keyword research',
        plainExplanation:
          'Broader coverage across secondary services, buyer modifiers, and regional variations.',
      },
      {
        title: 'Up to 4 active campaigns',
        plainExplanation:
          'Dedicated campaigns for distinct services, offers, or cities.',
      },
      {
        title: 'More detailed keyword segmentation',
        plainExplanation:
          'Grouping closely related keywords so search ads match the user’s exact query.',
      },
      {
        title: 'Search term analysis',
        plainExplanation:
          'Reviewing the actual search phrases triggering your ads to discover wins and waste.',
      },
      {
        title: 'Negative keyword refinement',
        plainExplanation:
          'Continuously blocking irrelevant queries to protect your daily budget.',
      },
      {
        title: 'Multiple service or location targeting where appropriate',
        plainExplanation:
          'Separating campaigns by city or service vertical when search volume supports it.',
      },
      {
        title: 'Ad copy variations',
        plainExplanation:
          'Testing distinct headlines and value propositions inside key ad groups.',
      },
      {
        title: 'Conversion tracking review',
        plainExplanation:
          'Checking form, call, or WhatsApp click tracking setup so actions are measured accurately.',
      },
      {
        title: 'Regular optimization',
        plainExplanation:
          'Consistent adjustments to bids, match types, and ad assets.',
      },
      {
        title: 'Monthly strategy review',
        plainExplanation:
          'Monthly review session covering search trends and campaign next steps.',
      },
      {
        title: 'Performance reporting with recommendations',
        plainExplanation:
          'Detailed monthly insights paired with practical suggestions for landing pages and keywords.',
      },
    ],
    ctaChooseLabel: 'Choose This Package',
    whatsappChooseMessage:
      "Hi Telca Marketing! I'm interested in the Google Ads Growth Package at PKR 50,000/month. I'd like to discuss my business requirements.",
    whatsappDiscussMessage:
      "Hi Telca Marketing! I'd like to discuss the Google Ads Growth Package (PKR 50,000/month) for my business.",
    comparison: {
      monthlyFee: 'PKR 50,000 / month',
      campaignScope: 'Up to 4 active Search campaigns',
      audienceResearch: 'Expanded keyword & location segmentation',
      campaignStrategy: 'Multi-service / location Search strategy',
      adCopywriting: 'Ad copy variations across groups',
      creativeTesting: 'Ad copy variation testing',
      retargetingApproach: 'Not included (Search-focused)',
      optimizationFrequency: 'Regular optimization · Search term refinement',
      reporting: 'Reporting with practical recommendations',
      strategicReviews: 'Monthly strategy review + conversion review',
    },
  },
  {
    id: 'google-scale',
    category: 'google',
    tier: 'scale',
    name: 'Google Ads Scale',
    shortName: 'Scale',
    platformLabel: 'Google Ads · Search Intent',
    monthlyFeeDisplay: 'PKR 85,000 / month',
    positioning:
      'For businesses with larger or more complex search advertising requirements.',
    overviewParagraph:
      'Google Ads Scale manages up to 6 active campaigns for Pakistani businesses with multiple divisions, locations, or competitive search categories. It incorporates deeper search term analysis, more frequent reviews, conversion tracking assessment, and strategic performance reporting.',
    suitableFor:
      'Businesses with multiple services, locations or a broader search advertising strategy.',
    whoShouldChooseExample:
      'Multi-city healthcare networks, established solar/engineering firms, automotive groups, or multi-service B2B providers.',
    whyChooseCopy:
      'Scale provides the structured depth, tighter review cadence, and tracking assessment required when managing high-intent search across multiple offers.',
    highlights: [
      'Everything in Growth + up to 6 active campaigns',
      'Advanced keyword & search intent planning',
      'Deeper search term analysis & tracking assessment',
      'More frequent reviews & strategic reporting',
    ],
    deliverables: [
      {
        title: 'Everything in Growth',
        plainExplanation:
          'Includes segmented Search campaigns, negative keyword hygiene, and copy testing.',
      },
      {
        title: 'Up to 6 active campaigns',
        plainExplanation:
          'Managing up to six campaigns across services, regions, or high-intent categories.',
      },
      {
        title: 'Advanced keyword and search intent planning',
        plainExplanation:
          'Mapping high-intent funnel tiers across competitive Pakistani search terms.',
      },
      {
        title: 'More complex campaign structures',
        plainExplanation:
          'Granular campaign segmentation to control budget by division or location.',
      },
      {
        title: 'Multiple services, locations or offers',
        plainExplanation:
          'Tailored search messaging and budget pacing per business unit.',
      },
      {
        title: 'Deeper search term analysis',
        plainExplanation:
          'Thorough query auditing to capture high-value terms and eliminate subtle waste.',
      },
      {
        title: 'More extensive optimization',
        plainExplanation:
          'Broader bid strategy, schedule, device, and ad asset adjustments.',
      },
      {
        title: 'Conversion tracking assessment',
        plainExplanation:
          'Ongoing evaluation of conversion signals across forms, calls, and key site actions.',
      },
      {
        title: 'Detailed performance analysis',
        plainExplanation:
          'Granular breakdown of campaign, ad group, and keyword-level efficiency.',
      },
      {
        title: 'More frequent campaign reviews',
        plainExplanation:
          'Tighter review cycles to keep active budgets responsive to market shifts.',
      },
      {
        title: 'Strategic reporting and recommendations',
        plainExplanation:
          'Comprehensive reporting connecting search insights to business priorities.',
      },
    ],
    ctaChooseLabel: 'Choose This Package',
    whatsappChooseMessage:
      "Hi Telca Marketing! I'm interested in the Google Ads Scale Package at PKR 85,000/month. I'd like to discuss my business requirements.",
    whatsappDiscussMessage:
      "Hi Telca Marketing! I'd like to discuss the Google Ads Scale Package (PKR 85,000/month) for our business.",
    comparison: {
      monthlyFee: 'PKR 85,000 / month',
      campaignScope: 'Up to 6 active campaigns · Multiple locations/offers',
      audienceResearch: 'Advanced keyword & search intent planning',
      campaignStrategy: 'Complex multi-division Search structure',
      adCopywriting: 'Segmented multi-offer Search ad copy',
      creativeTesting: 'Extensive Search ad & asset testing',
      retargetingApproach: 'Not included (Search-focused)',
      optimizationFrequency: 'More frequent reviews & extensive optimization',
      reporting: 'Detailed analysis & strategic reporting',
      strategicReviews: 'More frequent reviews + tracking assessment',
    },
  },
  {
    id: 'google-custom',
    category: 'google',
    tier: 'custom',
    name: 'Google Ads Custom',
    shortName: 'Custom',
    platformLabel: 'Google Ads · Bespoke Scope',
    monthlyFeeDisplay: 'Individual Pricing',
    positioning:
      'Custom Google Ads management built for multi-division or complex search requirements.',
    overviewParagraph:
      'For enterprises, multi-branch organizations, or businesses requiring custom tracking integrations and structures beyond 6 active campaigns, we quote a Custom Google Ads plan based strictly on complexity and agreed deliverables.',
    suitableFor:
      'Businesses with multiple divisions, multi-city search strategies, or custom tracking and reporting needs.',
    whoShouldChooseExample:
      'Large multi-branch clinics, nationwide B2B distributors, or multi-project real estate organizations.',
    whyChooseCopy:
      'Final pricing reflects your exact campaign complexity and agreed deliverables—never inflated by rigid preset tiers.',
    highlights: [
      'Larger campaign structures & multiple locations',
      'Complex keyword strategies & multiple divisions',
      'Additional campaign types where appropriate',
      'Custom tracking & reporting requirements',
    ],
    deliverables: [
      {
        title: 'Larger campaign structures',
        plainExplanation: 'Managing beyond 6 campaigns segmented cleanly by division or market.',
      },
      {
        title: 'Multiple locations',
        plainExplanation: 'Dedicated regional search structures across Pakistan.',
      },
      {
        title: 'More complex keyword strategies',
        plainExplanation: 'Comprehensive intent mapping across broad product or service portfolios.',
      },
      {
        title: 'Multiple business divisions',
        plainExplanation: 'Separate budgets, messaging, and KPIs per department.',
      },
      {
        title: 'Additional campaign types where appropriate',
        plainExplanation: 'Evaluating supplementary Google campaign types only when aligned with goals.',
      },
      {
        title: 'Custom tracking and reporting requirements',
        plainExplanation: 'Tailored conversion verification and stakeholder reporting formats.',
      },
    ],
    ctaChooseLabel: 'Discuss a Custom Google Ads Plan',
    whatsappChooseMessage:
      "Hi Telca Marketing! I'd like to discuss a Custom Google Ads Plan tailored to my business requirements.",
    whatsappDiscussMessage:
      "Hi Telca Marketing! I'd like to discuss a Custom Google Ads Plan and share our search scope.",
  },
];

export const bundlePackages: PricingPackageItem[] = [
  {
    id: 'bundle-starter',
    category: 'bundle',
    tier: 'starter',
    name: 'Starter Bundle',
    shortName: 'Starter Bundle',
    platformLabel: 'Meta Starter + Google Starter · 10% Bundle Discount',
    originalCombinedFeeDisplay: 'PKR 55,000 / month',
    monthlyFeeDisplay: 'PKR 49,500 / month',
    discountNote: '10% off combined management fee (Save PKR 5,500/mo)',
    positioning:
      'Coordinated Meta Ads Starter and Google Ads Starter management with a 10% bundle discount on combined management fees.',
    overviewParagraph:
      'Combine Meta Starter (PKR 25,000) and Google Starter (PKR 30,000) into one connected strategy at PKR 49,500/month—10% off the combined management fee. Reach prospects browsing Facebook and Instagram while capturing active buyers searching Google.',
    suitableFor:
      'Growing local businesses and clinics starting both social discovery and Google Search together.',
    whoShouldChooseExample:
      'A local healthcare clinic, salon, or service business starting both Facebook/Instagram inquiries and Google Search capture simultaneously.',
    whyChooseCopy:
      'Instead of running disconnected Meta and Google efforts, Starter Bundle aligns messaging across both platforms and reduces combined management fees by 10%.',
    highlights: [
      'Meta Starter + Google Starter deliverables',
      'Coordinated advertising planning',
      'Combined performance overview',
      'Cross-platform recommendations',
    ],
    deliverables: [
      {
        title: 'Meta Starter deliverables',
        plainExplanation:
          'All deliverables included in Meta Ads Starter (up to 2 active Meta campaigns, audience research, weekly monitoring, monthly report).',
      },
      {
        title: 'Google Starter deliverables',
        plainExplanation:
          'All deliverables included in Google Ads Starter (up to 2 active Search campaigns, keyword research, negative keywords, weekly monitoring, monthly report).',
      },
      {
        title: 'Coordinated advertising planning',
        plainExplanation:
          'Aligning offers and messaging between social ads and search ads.',
      },
      {
        title: 'Combined performance overview',
        plainExplanation:
          'Reviewing Meta and Google activity together so you see the full picture clearly.',
      },
      {
        title: 'Cross-platform recommendations',
        plainExplanation:
          'Guidance on how insights from search queries and social ads inform each other.',
      },
    ],
    ctaChooseLabel: 'Choose This Package',
    whatsappChooseMessage:
      "Hi Telca Marketing! I'm interested in the Starter Bundle (Meta Starter + Google Starter) at PKR 49,500/month. I'd like to discuss my business requirements.",
    whatsappDiscussMessage:
      "Hi Telca Marketing! I'd like to discuss the Starter Bundle (PKR 49,500/month) for Meta and Google Ads.",
    comparison: {
      monthlyFee: 'PKR 49,500 / mo (Standard PKR 55,000)',
      campaignScope: 'Up to 2 Meta + 2 Google Search campaigns',
      audienceResearch: 'Meta audience + Google search intent research',
      campaignStrategy: 'Coordinated foundational strategy',
      adCopywriting: 'Meta & Google Search ad copywriting',
      creativeTesting: 'Basic Meta creative direction (client assets)',
      retargetingApproach: 'Not included in Starter tier',
      optimizationFrequency: 'Weekly monitoring · Basic optimization',
      reporting: 'Combined performance overview',
      strategicReviews: 'Cross-platform recommendations',
    },
  },
  {
    id: 'bundle-growth',
    category: 'bundle',
    tier: 'growth',
    name: 'Growth Bundle',
    shortName: 'Growth Bundle',
    platformLabel: 'Meta Growth + Google Growth · 10% Bundle Discount',
    originalCombinedFeeDisplay: 'PKR 95,000 / month',
    monthlyFeeDisplay: 'PKR 85,500 / month',
    discountNote: '10% off combined management fee (Save PKR 9,500/mo)',
    positioning:
      'Coordinated Meta Ads Growth and Google Ads Growth management for businesses scaling across both platforms.',
    overviewParagraph:
      'Pair Meta Growth (PKR 45,000) and Google Growth (PKR 50,000) at PKR 85,500/month—saving 10% on combined management fees. Connect structured Meta audience testing and retargeting with segmented Google Search campaigns under one unified monthly review.',
    suitableFor:
      'Established businesses seeking coordinated awareness, retargeting, and high-intent search capture.',
    whoShouldChooseExample:
      'Solar providers, visa consultancies, multi-treatment clinics, and real estate teams building consistent demand across social and search.',
    whyChooseCopy:
      'Growth Bundle unifies testing across Meta and keyword segmentation across Google under one connected strategy and unified monthly review.',
    highlights: [
      'Meta Growth + Google Growth deliverables',
      'Coordinated audience and campaign planning',
      'Cross-platform performance analysis',
      'Unified monthly performance review',
    ],
    deliverables: [
      {
        title: 'Meta Growth deliverables',
        plainExplanation:
          'All Meta Ads Growth deliverables (up to 4 active campaigns, creative testing, retargeting where data allows, monthly review).',
      },
      {
        title: 'Google Growth deliverables',
        plainExplanation:
          'All Google Ads Growth deliverables (up to 4 active Search campaigns, search term analysis, negative keyword refinement, conversion review).',
      },
      {
        title: 'Coordinated audience and campaign planning',
        plainExplanation:
          'Synchronizing Meta discovery audiences with Google Search intent targeting.',
      },
      {
        title: 'Cross-platform performance analysis',
        plainExplanation:
          'Evaluating how social engagement and search inquiries complement each other.',
      },
      {
        title: 'Combined optimization recommendations',
        plainExplanation:
          'Unified suggestions across creatives, search terms, and conversion paths.',
      },
      {
        title: 'Unified monthly performance review',
        plainExplanation:
          'One cohesive monthly strategy discussion covering both Meta and Google Ads.',
      },
    ],
    ctaChooseLabel: 'Choose This Package',
    whatsappChooseMessage:
      "Hi Telca Marketing! I'm interested in the Growth Bundle (Meta Growth + Google Growth) at PKR 85,500/month. I'd like to discuss my business requirements.",
    whatsappDiscussMessage:
      "Hi Telca Marketing! I'd like to discuss the Growth Bundle (PKR 85,500/month) for both Meta Ads and Google Ads.",
    comparison: {
      monthlyFee: 'PKR 85,500 / mo (Standard PKR 95,000)',
      campaignScope: 'Up to 4 Meta + 4 Google Search campaigns',
      audienceResearch: 'Multi-segment Meta + expanded Google intent',
      campaignStrategy: 'Coordinated audience & campaign planning',
      adCopywriting: 'Angle & copy variations across both platforms',
      creativeTesting: 'Meta creative testing + Search copy testing',
      retargetingApproach: 'Meta retargeting where sufficient data exists',
      optimizationFrequency: 'Regular monitoring & optimization',
      reporting: 'Cross-platform performance analysis',
      strategicReviews: 'Unified monthly performance review',
    },
  },
  {
    id: 'bundle-scale',
    category: 'bundle',
    tier: 'scale',
    name: 'Scale Bundle',
    shortName: 'Scale Bundle',
    platformLabel: 'Meta Scale + Google Scale · 10% Bundle Discount',
    originalCombinedFeeDisplay: 'PKR 160,000 / month',
    monthlyFeeDisplay: 'PKR 144,000 / month',
    discountNote: '10% off combined management fee (Save PKR 16,000/mo)',
    positioning:
      'Comprehensive multi-platform management combining Meta Scale and Google Scale with a 10% bundle discount.',
    overviewParagraph:
      'Combine Meta Scale (PKR 75,000) and Google Scale (PKR 85,000) at PKR 144,000/month—10% off the combined management fee. Designed for multi-service, multi-location, or complex advertisers wanting coordinated high-capacity campaign management across Meta and Google.',
    suitableFor:
      'Multi-location businesses, high-volume brands, and complex multi-offer advertisers across Pakistan.',
    whoShouldChooseExample:
      'Large clinics, real estate developers, automotive dealerships, and multi-division firms advertising across several offers and cities.',
    whyChooseCopy:
      'Scale Bundle brings together Telca’s deepest Meta and Google management tiers with coordinated multi-platform strategy and conversion tracking reviews.',
    highlights: [
      'Meta Scale + Google Scale deliverables',
      'Coordinated multi-platform campaign strategy',
      'Broader performance analysis & combined reporting',
      'Strategic optimization recommendations',
    ],
    deliverables: [
      {
        title: 'Meta Scale deliverables',
        plainExplanation:
          'All Meta Ads Scale deliverables (up to 6 active campaigns, extensive testing, advanced retargeting planning, conversion review).',
      },
      {
        title: 'Google Scale deliverables',
        plainExplanation:
          'All Google Ads Scale deliverables (up to 6 active Search campaigns, deeper search term analysis, tracking assessment, frequent reviews).',
      },
      {
        title: 'Coordinated multi-platform campaign strategy',
        plainExplanation:
          'Full-funnel planning aligning social discovery, retargeting, and active search intent.',
      },
      {
        title: 'Broader performance analysis',
        plainExplanation:
          'Cross-channel evaluation across locations, offers, and customer segments.',
      },
      {
        title: 'Combined reporting',
        plainExplanation:
          'Comprehensive consolidated reporting covering both platforms cleanly.',
      },
      {
        title: 'Strategic optimization recommendations',
        plainExplanation:
          'Ongoing strategic input across messaging, targeting, and campaign structure.',
      },
      {
        title: 'More comprehensive campaign planning',
        plainExplanation:
          'Coordinated forward planning for seasonal campaigns, launches, and regional priorities.',
      },
    ],
    ctaChooseLabel: 'Choose This Package',
    whatsappChooseMessage:
      "Hi Telca Marketing! I'm interested in the Scale Bundle (Meta Scale + Google Scale) at PKR 144,000/month. I'd like to discuss my business requirements.",
    whatsappDiscussMessage:
      "Hi Telca Marketing! I'd like to discuss the Scale Bundle (PKR 144,000/month) for our multi-platform campaigns.",
    comparison: {
      monthlyFee: 'PKR 144,000 / mo (Standard PKR 160,000)',
      campaignScope: 'Up to 6 Meta + 6 Google Search campaigns',
      audienceResearch: 'Deep Meta segmentation + advanced Search intent',
      campaignStrategy: 'Coordinated multi-platform strategy',
      adCopywriting: 'Multi-offer copy across Meta & Google',
      creativeTesting: 'Extensive Meta creative + Search ad testing',
      retargetingApproach: 'Advanced Meta retargeting where suitable',
      optimizationFrequency: 'More frequent optimization & reviews',
      reporting: 'Combined reporting & broader analysis',
      strategicReviews: 'Strategic review + tracking assessments',
    },
  },
  {
    id: 'bundle-custom',
    category: 'bundle',
    tier: 'custom',
    name: 'Custom Bundle',
    shortName: 'Custom Bundle',
    platformLabel: 'Custom Meta + Custom Google · 10% Bundle Discount',
    originalCombinedFeeDisplay: 'Based on scope',
    monthlyFeeDisplay: '10% off agreed combined fee',
    discountNote: '10% discount applies to the combined management fee only',
    positioning:
      'A tailored combination of Meta and Google Ads management with 10% off the agreed combined management fee.',
    overviewParagraph:
      'For businesses with requirements beyond standard tiers on one or both platforms, we scope a Custom Meta + Google Bundle around your exact locations, offers, and reporting needs—and apply a 10% bundle discount to the agreed combined management fee. Advertising budgets remain separate.',
    suitableFor:
      'Businesses needing bespoke scope across Meta Ads and Google Ads (or pairing different tier levels together).',
    whoShouldChooseExample:
      'Organizations operating nationwide, managing multiple business divisions, or needing customized cross-platform deliverables.',
    whyChooseCopy:
      'Final scope and pricing are discussed openly according to your requirements, with the 10% bundle discount applied cleanly to the combined management fee.',
    highlights: [
      'Tailored Meta Ads + Google Ads management scope',
      '10% off the agreed combined management fee',
      'Scope & deliverables agreed clearly beforehand',
      'Ad spend remains separate & paid directly to platforms',
    ],
    deliverables: [
      {
        title: 'Tailored Meta & Google Ads scope',
        plainExplanation:
          'Combining exact Meta Ads and Google Ads deliverables suited to your business structure.',
      },
      {
        title: '10% combined management fee discount',
        plainExplanation:
          'Applies strictly to the combined agency management fee—not to ad spend, taxes, or external services.',
      },
      {
        title: 'Coordinated cross-platform planning',
        plainExplanation:
          'Unified campaign architecture across Facebook, Instagram, and Google Search.',
      },
      {
        title: 'Custom reporting & review cadence',
        plainExplanation:
          'Structured reporting schedule aligned with your management team.',
      },
    ],
    ctaChooseLabel: 'Discuss a Custom Bundle',
    whatsappChooseMessage:
      "Hi Telca Marketing! I'm interested in a Custom Meta + Google Bundle (10% off the agreed combined management fee) and would like to discuss our scope.",
    whatsappDiscussMessage:
      "Hi Telca Marketing! I'd like to discuss a Custom Meta + Google Bundle tailored to our requirements.",
  },
];
