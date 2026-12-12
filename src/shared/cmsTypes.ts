export type AdminSectionKey =
  | 'dashboard'
  | 'website-pages'
  | 'website-sections'
  | 'website-navigation'
  | 'website-header-footer'
  | 'website-design'
  | 'inquiries'
  | 'forms'
  | 'analytics'
  | 'insights'
  | 'seo'
  | 'policies'
  | 'social'
  | 'contact'
  | 'media'
  | 'users'
  | 'integrations'
  | 'notifications'
  | 'backups'
  | 'activity-logs'
  | 'security'
  | 'settings';

export type InquiryStatus =
  | 'New'
  | 'Contacted'
  | 'Qualified'
  | 'Meeting Scheduled'
  | 'Converted'
  | 'Not Interested'
  | 'Spam';

export type InquirySourceType =
  | 'contact_form'
  | 'free_audit'
  | 'free_consultation'
  | 'custom_inquiry'
  | 'other_form';

export interface CompanySettings {
  companyName: string;
  slogan: string;
  logoUrl: string;
  faviconUrl: string;
  email: string;
  whatsappNumber: string;
  whatsappDisplay: string;
  phoneNumber: string;
  address: string;
  location: string;
  websiteUrl: string;
  footerText: string;
  copyrightText: string;
  headerCtaText: string;
  headerCtaTarget: string;
  headerVisible: boolean;
  footerVisible: boolean;
  announcementBarEnabled: boolean;
  announcementBarText: string;
  announcementBarLink: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  publishStatus: 'published' | 'draft_preview';
  timezone: string;
  language: string;
  contactPageHeadline: string;
  contactPageSubtext: string;
}

export interface DesignSettings {
  primaryAccent: string;
  secondaryChampagne: string;
  darkBg: string;
  lightBg: string;
  displayFont: 'Bricolage Grotesque' | 'Plus Jakarta Sans' | 'Outfit' | 'Manrope';
  bodyFont: 'Plus Jakarta Sans' | 'DM Sans' | 'Manrope';
  baseFontSizePx: number;
  buttonRadius: 'full' | 'lg' | 'md';
  sectionSpacing: 'compact' | 'comfortable' | 'editorial';
  animationIntensity: 'full' | 'subtle' | 'reduced';
  headerLayout: 'standard' | 'centered';
  footerLayout: 'multi-column' | 'minimal';
}

export interface NavLinkItem {
  id: string;
  label: string;
  target: string;
  type: 'section' | 'page' | 'external';
  visible: boolean;
  orderIndex: number;
}

export interface CookieConsentSettings {
  enabled: boolean;
  bannerTitle: string;
  bannerText: string;
  analyticsDefaultConsent: boolean;
  marketingDefaultConsent: boolean;
}

export interface SectionBlock {
  id: string;
  title: string;
  subtitle?: string;
  description: string;
  badge?: string;
  ctaText?: string;
  ctaHref?: string;
  imageUrl?: string;
}

export interface SiteSectionContent {
  kicker: string;
  heading: string;
  subheading: string;
  description: string;
  ctaText: string;
  ctaHref: string;
  secondaryCtaText: string;
  secondaryCtaHref: string;
  backgroundStyle: 'obsidian' | 'charcoal' | 'ivory' | 'gradient';
  imageUrl: string;
  videoUrl: string;
  animationMode: 'full' | 'subtle' | 'none';
  blocks: SectionBlock[];
}

export interface SiteSectionRecord {
  id: string;
  slug: string;
  title: string;
  visible: boolean;
  orderIndex: number;
  status: 'published' | 'draft';
  published: SiteSectionContent;
  draft: SiteSectionContent;
  updatedAt: string;
  publishedAt: string | null;
}

export interface SitePageRecord {
  id: string;
  slug: string;
  title: string;
  pageType: 'system' | 'custom';
  status: 'published' | 'draft' | 'unpublished';
  seoTitle: string;
  seoDescription: string;
  canonicalUrl: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  noindex: boolean;
  content: {
    heroKicker: string;
    heroTitle: string;
    heroSubtitle: string;
    bodyMarkdown: string;
    ctaText: string;
    ctaHref: string;
  };
  draftContent: {
    heroKicker: string;
    heroTitle: string;
    heroSubtitle: string;
    bodyMarkdown: string;
    ctaText: string;
    ctaHref: string;
  };
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

export interface SocialLinkRecord {
  id: string;
  platform: string;
  username: string;
  url: string;
  iconKey: string;
  showIcon: boolean;
  enabled: boolean;
  orderIndex: number;
  updatedAt: string;
}

export type FormFieldType =
  | 'text'
  | 'email'
  | 'phone'
  | 'textarea'
  | 'select'
  | 'radio'
  | 'checkbox'
  | 'url';

export interface FormFieldConfig {
  id: string;
  name: string;
  label: string;
  type: FormFieldType;
  placeholder?: string;
  required: boolean;
  options?: string[];
  minLength?: number;
  maxLength?: number;
  orderIndex: number;
}

export interface FormConfigRecord {
  id: string;
  slug: string;
  title: string;
  description: string;
  submitLabel: string;
  successMessage: string;
  destinationType: 'database' | 'database_and_email' | 'database_and_whatsapp';
  destinationValue: string;
  enabled: boolean;
  fields: FormFieldConfig[];
  updatedAt: string;
  submissionCount?: number;
}

export interface InquiryRecord {
  id: string;
  referenceId: string;
  sourceType: InquirySourceType;
  formSlug: string;
  fullName: string;
  businessName: string;
  email: string;
  whatsappNumber: string;
  phoneNumber: string;
  industry: string;
  city: string;
  country: string;
  service: string;
  challenge: string;
  monthlyBudget: string;
  message: string;
  extraFields: Record<string, unknown>;
  landingPage: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  status: InquiryStatus;
  notes: string;
  archived: boolean;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PolicyRecord {
  id: string;
  slug: string;
  title: string;
  contentMarkdown: string;
  effectiveDate: string;
  lastUpdatedDate: string;
  version: number;
  status: 'published' | 'draft' | 'unpublished';
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

export interface MediaAssetRecord {
  id: string;
  filename: string;
  originalName: string;
  folder: string;
  mimeType: string;
  mediaKind: 'image' | 'video' | 'logo' | 'document';
  sizeBytes: number;
  altText: string;
  publicUrl: string;
  createdAt: string;
  updatedAt: string;
  inUseLocations?: string[];
}

export interface PublicSitePayload {
  company: CompanySettings;
  design: DesignSettings;
  navigation: NavLinkItem[];
  cookieConsent: CookieConsentSettings;
  sections: SiteSectionRecord[];
  pages: SitePageRecord[];
  socialLinks: SocialLinkRecord[];
  forms: FormConfigRecord[];
  policies: PolicyRecord[];
  seo: {
    siteUrl: string;
    robotsTxt: string;
    sitemapEnabled: boolean;
    globalSchemaJson: string;
  };
  integrations: {
    ga4MeasurementId?: string;
    gtmContainerId?: string;
    metaPixelId?: string;
    gscVerificationMeta?: string;
    whatsappTrackingEnabled: boolean;
    googleAuthEnabled: boolean;
  };
}
