import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  bundlePackages,
  googleAdsPackages,
  metaAdsPackages,
} from '../config/pakistanPricing';
import type {
  CompanySettings,
  InquiryRecord,
  InquirySourceType,
  InquiryStatus,
} from '../shared/cmsTypes';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';

const VALID_ID_RE = /^[a-zA-Z0-9_-]+$/;
const VALID_REF_RE = /^[A-Z0-9-]+$/;

const AUTHORIZED_ADMIN_EMAILS = new Set([
  'uzairofficials001@gmail.com',
  'telcamarketing@gmail.com',
]);

function clampStr(val: unknown, maxLen: number, fallback = ''): string {
  const s = typeof val === 'string' ? val.trim() : '';
  const result = s || fallback;
  return result.slice(0, maxLen);
}

function sanitizeDocId(raw: string, prefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
  if (cleaned.length >= 4 && VALID_ID_RE.test(cleaned)) {
    return cleaned;
  }
  return `${prefix}-${Date.now()}`;
}

function formatTimestamp(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString();
  }
  if (ts && typeof ts === 'object' && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    return (ts as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof ts === 'string' && ts) return ts;
  return new Date().toISOString();
}

export async function ensureAdminDocInFirestore(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.email || !user.emailVerified) return false;
  const emailLower = user.email.toLowerCase();
  if (!AUTHORIZED_ADMIN_EMAILS.has(emailLower)) return false;
  if (!VALID_ID_RE.test(user.uid) || user.uid.length < 4) return false;

  const path = `admins/${user.uid}`;
  try {
    const ref = doc(db, 'admins', user.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        email: emailLower.slice(0, 160),
        role: 'super_admin',
        createdAt: serverTimestamp(),
      });
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncVisitorToFirestore(params: {
  uid: string;
  displayName: string;
  businessName?: string;
  email: string;
  provider: 'google' | 'email';
}): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== params.uid) return;
  if (!VALID_ID_RE.test(params.uid) || params.uid.length < 4) return;

  const publicPath = `users/${params.uid}`;
  const privatePath = `users/${params.uid}/private/info`;
  const displayName = clampStr(params.displayName, 120, 'Telca Visitor');
  const businessName = clampStr(params.businessName || '', 140);
  const email = clampStr(params.email.toLowerCase(), 160);

  try {
    const publicRef = doc(db, 'users', params.uid);
    const existingPublic = await getDoc(publicRef);
    if (existingPublic.exists()) {
      await updateDoc(publicRef, {
        displayName,
        businessName,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(publicRef, {
        uid: params.uid,
        displayName,
        businessName,
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, publicPath);
  }

  try {
    const privateRef = doc(db, 'users', params.uid, 'private', 'info');
    const existingPrivate = await getDoc(privateRef);
    if (existingPrivate.exists()) {
      await updateDoc(privateRef, {
        email,
        provider: params.provider,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(privateRef, {
        uid: params.uid,
        email,
        provider: params.provider,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }
}

export interface SaveInquiryInput {
  referenceId: string;
  sourceType: InquirySourceType;
  formSlug: string;
  fullName: string;
  businessName?: string;
  email?: string;
  phoneNumber: string;
  industry?: string;
  city?: string;
  country?: string;
  service?: string;
  challenge?: string;
  monthlyBudget?: string;
  message?: string;
  landingPage?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
}

export async function saveInquiryToFirestore(input: SaveInquiryInput): Promise<string> {
  const refRaw = input.referenceId.toUpperCase().replace(/[^A-Z0-9-]/g, '');
  const referenceId =
    refRaw.length >= 4 && VALID_REF_RE.test(refRaw)
      ? refRaw.slice(0, 64)
      : `TM-PK-${Date.now().toString(36).toUpperCase()}`;

  const docId = sanitizeDocId(`inq-${referenceId}`, 'inq');
  const fullNameRaw = clampStr(input.fullName, 120, 'Business Inquiry');
  const fullName = fullNameRaw.length >= 2 ? fullNameRaw : 'Business Inquiry';
  const path = `inquiries/${docId}`;

  const payload = {
    id: docId,
    referenceId,
    sourceType: input.sourceType,
    formSlug: clampStr(input.formSlug, 80, 'contact-form'),
    fullName,
    businessName: clampStr(input.businessName, 140),
    email: clampStr(input.email?.toLowerCase(), 160),
    phoneNumber: clampStr(input.phoneNumber, 32),
    industry: clampStr(input.industry, 100),
    city: clampStr(input.city, 100),
    country: clampStr(input.country, 60, 'Pakistan'),
    service: clampStr(input.service, 80),
    challenge: clampStr(input.challenge, 1500),
    monthlyBudget: clampStr(input.monthlyBudget, 80),
    message: clampStr(input.message, 1500),
    landingPage: clampStr(input.landingPage, 200, '/'),
    utmSource: clampStr(input.utmSource, 100),
    utmMedium: clampStr(input.utmMedium, 100),
    utmCampaign: clampStr(input.utmCampaign, 120),
    status: 'New' as InquiryStatus,
    notes: '',
    archived: false,
    submittedByUid: auth.currentUser?.uid ? clampStr(auth.currentUser.uid, 128) : '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'inquiries', docId), payload);
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listInquiriesFromFirestore(maxCount = 100): Promise<InquiryRecord[]> {
  const path = 'inquiries';
  try {
    const q = query(
      collection(db, 'inquiries'),
      orderBy('createdAt', 'desc'),
      limit(Math.min(maxCount, 100))
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        referenceId: String(data.referenceId || d.id),
        sourceType: (data.sourceType || 'contact_form') as InquirySourceType,
        formSlug: String(data.formSlug || 'contact-form'),
        fullName: String(data.fullName || ''),
        businessName: String(data.businessName || ''),
        email: String(data.email || ''),
        whatsappNumber: String(data.phoneNumber || ''),
        phoneNumber: String(data.phoneNumber || ''),
        industry: String(data.industry || ''),
        city: String(data.city || ''),
        country: String(data.country || 'Pakistan'),
        service: String(data.service || ''),
        challenge: String(data.challenge || ''),
        monthlyBudget: String(data.monthlyBudget || ''),
        message: String(data.message || ''),
        extraFields: {},
        landingPage: String(data.landingPage || '/'),
        utmSource: String(data.utmSource || ''),
        utmMedium: String(data.utmMedium || ''),
        utmCampaign: String(data.utmCampaign || ''),
        status: (data.status || 'New') as InquiryStatus,
        notes: String(data.notes || ''),
        archived: Boolean(data.archived),
        deletedAt: null,
        createdAt: formatTimestamp(data.createdAt),
        updatedAt: formatTimestamp(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateInquiryInFirestore(record: Partial<InquiryRecord> & { referenceId: string }): Promise<void> {
  const docId = sanitizeDocId(`inq-${record.referenceId.toUpperCase()}`, 'inq');
  const path = `inquiries/${docId}`;
  try {
    const ref = doc(db, 'inquiries', docId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;

    const patch: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (record.fullName !== undefined) patch.fullName = clampStr(record.fullName, 120, 'Business Inquiry');
    if (record.businessName !== undefined) patch.businessName = clampStr(record.businessName, 140);
    if (record.email !== undefined) patch.email = clampStr(record.email.toLowerCase(), 160);
    if (record.phoneNumber !== undefined) patch.phoneNumber = clampStr(record.phoneNumber, 32);
    if (record.industry !== undefined) patch.industry = clampStr(record.industry, 100);
    if (record.city !== undefined) patch.city = clampStr(record.city, 100);
    if (record.service !== undefined) patch.service = clampStr(record.service, 80);
    if (record.challenge !== undefined) patch.challenge = clampStr(record.challenge, 1500);
    if (record.monthlyBudget !== undefined) patch.monthlyBudget = clampStr(record.monthlyBudget, 80);
    if (record.message !== undefined) patch.message = clampStr(record.message, 1500);
    if (record.status !== undefined) patch.status = record.status;
    if (record.notes !== undefined) patch.notes = clampStr(record.notes, 2000);
    if (record.archived !== undefined) patch.archived = Boolean(record.archived);

    await updateDoc(ref, patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInquiryInFirestore(referenceId: string): Promise<void> {
  const docId = sanitizeDocId(`inq-${referenceId.toUpperCase()}`, 'inq');
  const path = `inquiries/${docId}`;
  try {
    await deleteDoc(doc(db, 'inquiries', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncPackagesDatasetToFirestore(): Promise<number> {
  const allPackages = [...metaAdsPackages, ...googleAdsPackages, ...bundlePackages];
  const path = 'site_packages';
  try {
    const batch = writeBatch(db);
    allPackages.forEach((pkg, idx) => {
      const id = sanitizeDocId(pkg.id, 'pkg');
      batch.set(doc(db, 'site_packages', id), {
        id,
        category: pkg.category,
        name: clampStr(pkg.name, 120),
        monthlyFeeDisplay: clampStr(pkg.monthlyFeeDisplay, 80),
        billingNote: clampStr(pkg.discountNote || pkg.positioning || 'Management fee separate from ad spend.', 200),
        summary: clampStr(pkg.overviewParagraph || pkg.positioning, 1000, 'Performance marketing management package.'),
        popular: pkg.tier === 'growth',
        orderIndex: idx,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
    return allPackages.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncCompanySettingsToFirestore(company: CompanySettings): Promise<void> {
  const path = 'site_settings/company';
  try {
    await setDoc(doc(db, 'site_settings', 'company'), {
      key: 'company',
      companyName: clampStr(company.companyName, 120, 'Telca Marketing'),
      slogan: clampStr(company.slogan, 200),
      email: clampStr(company.email, 160),
      whatsappDisplay: clampStr(company.whatsappDisplay, 40),
      location: clampStr(company.location, 120),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncInquiriesToFirestore(inquiries: InquiryRecord[]): Promise<number> {
  const path = 'inquiries';
  try {
    const existingList = await listInquiriesFromFirestore(100);
    const existingIds = new Set(existingList.map((item) => item.id));
    let synced = 0;

    for (const inq of inquiries) {
      const refRaw = inq.referenceId.toUpperCase().replace(/[^A-Z0-9-]/g, '');
      const referenceId =
        refRaw.length >= 4 && VALID_REF_RE.test(refRaw)
          ? refRaw.slice(0, 64)
          : `TM-PK-${Date.now().toString(36).toUpperCase()}`;
      const docId = sanitizeDocId(`inq-${referenceId}`, 'inq');

      if (!existingIds.has(docId)) {
        const fullNameRaw = clampStr(inq.fullName, 120, 'Business Inquiry');
        await setDoc(doc(db, 'inquiries', docId), {
          id: docId,
          referenceId,
          sourceType: inq.sourceType,
          formSlug: clampStr(inq.formSlug, 80, 'contact-form'),
          fullName: fullNameRaw.length >= 2 ? fullNameRaw : 'Business Inquiry',
          businessName: clampStr(inq.businessName, 140),
          email: clampStr(inq.email?.toLowerCase(), 160),
          phoneNumber: clampStr(inq.phoneNumber || inq.whatsappNumber, 32),
          industry: clampStr(inq.industry, 100),
          city: clampStr(inq.city, 100),
          country: clampStr(inq.country, 60, 'Pakistan'),
          service: clampStr(inq.service, 80),
          challenge: clampStr(inq.challenge, 1500),
          monthlyBudget: clampStr(inq.monthlyBudget, 80),
          message: clampStr(inq.message, 1500),
          landingPage: clampStr(inq.landingPage, 200, '/'),
          utmSource: clampStr(inq.utmSource, 100),
          utmMedium: clampStr(inq.utmMedium, 100),
          utmCampaign: clampStr(inq.utmCampaign, 120),
          status: 'New',
          notes: '',
          archived: false,
          submittedByUid: auth.currentUser?.uid ? clampStr(auth.currentUser.uid, 128) : '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        if (inq.status !== 'New' || inq.archived || inq.notes) {
          await updateInquiryInFirestore({ ...inq, referenceId });
        }
        synced += 1;
      } else {
        await updateInquiryInFirestore({ ...inq, referenceId });
        synced += 1;
      }
    }
    return synced;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function isFirebaseAdminReady(): Promise<boolean> {
  if (typeof auth.authStateReady === 'function') {
    await Promise.race([
      auth.authStateReady(),
      new Promise((resolve) => setTimeout(resolve, 1200)),
    ]);
  }
  const user = auth.currentUser;
  if (!user || !user.email || !user.emailVerified) return false;
  return AUTHORIZED_ADMIN_EMAILS.has(user.email.toLowerCase());
}
