import { AppLanguage } from '../types/community';

const en = {
  appName: 'CommunityOS',
  communityName: 'Arbor Grove Enclave',
  communitySub: 'Sector A · Metropolitan Precinct',
  roles: {
    member: 'Resident',
    agent: 'Collection Agent',
    guard: 'Security Guard',
  },
  memberNav: {
    home: 'Home',
    properties: 'Properties',
    services: 'Services',
    notifications: 'Alerts',
    profile: 'Profile',
  },
  agentNav: {
    dashboard: 'Dashboard',
    collect: 'Collect',
    history: 'History',
    summary: 'Summary',
    profile: 'Profile',
  },
  guardNav: {
    gate: 'Gate',
    scan: 'Scan Pass',
    visitors: 'Visitors',
    activity: 'Activity',
    profile: 'Profile',
  },
  greeting: 'Good morning',
  outstandingDues: 'Outstanding Dues',
  lastPayment: 'Last Payment',
  openComplaints: 'Open Complaints',
  upcomingEvents: 'Upcoming Events',
  quickActions: 'Quick Actions',
  payDues: 'Pay Dues',
  viewStatement: 'Statement',
  submitComplaint: 'Complaint',
  visitorInvite: 'Invite Visitor',
  communityEvents: 'Events',
  contactMgmt: 'Management',
  recentAnnouncements: 'Announcements & Circulars',
  switchProperty: 'Switch Property',
  offlineBanner: 'Offline mode active — new payments will queue locally and sync automatically.',
  syncQueue: 'Sync Queued Items',
  signInCloud: 'Sign in with Google',
  cloudSynced: 'Cloud Sync Active',
  localPreview: 'Local Preview',
  loadSampleCloud: 'Load Sample Workspace',
};

const ur: typeof en = {
  appName: 'کمیونٹی او ایس',
  communityName: 'آربر گروو انکلیو',
  communitySub: 'سیکٹر اے · میٹروپولیٹن پریسنکٹ',
  roles: {
    member: 'رہائشی رکن',
    agent: 'وصولی نمائندہ',
    guard: 'سیکیورٹی گارڈ',
  },
  memberNav: {
    home: 'ہوم',
    properties: 'جائیدادیں',
    services: 'خدمات',
    notifications: 'اطلاعات',
    profile: 'پروفائل',
  },
  agentNav: {
    dashboard: 'ڈیش بورڈ',
    collect: 'وصولی',
    history: 'ریکارڈ',
    summary: 'خلاصہ',
    profile: 'پروفائل',
  },
  guardNav: {
    gate: 'گیٹ',
    scan: 'اسکین پاس',
    visitors: 'ملاقاتی',
    activity: 'سرگرمی',
    profile: 'پروفائل',
  },
  greeting: 'خوش آمدید',
  outstandingDues: 'واجب الادا بقایاجات',
  lastPayment: 'آخری ادائیگی',
  openComplaints: 'جاری شکایات',
  upcomingEvents: 'آنے والی تقریبات',
  quickActions: 'فوری اقدامات',
  payDues: 'ادائیگی کریں',
  viewStatement: 'اسٹیٹمنٹ',
  submitComplaint: 'شکایت درج کریں',
  visitorInvite: 'ملاقاتی پاس',
  communityEvents: 'تقریبات',
  contactMgmt: 'انتظامیہ رابطہ',
  recentAnnouncements: 'اعلانات اور سرکلرز',
  switchProperty: 'جائیداد تبدیل کریں',
  offlineBanner: 'آف لائن موڈ فعال ہے — نئی ادائیگیاں مقامی طور پر محفوظ ہو کر خودکار سنک ہوں گی۔',
  syncQueue: 'محفوظ ریکارڈ سنک کریں',
  signInCloud: 'گوگل سے سائن ان کریں',
  cloudSynced: 'کلاؤڈ سنک فعال',
  localPreview: 'مقامی پیش نظارہ',
  loadSampleCloud: 'نمونہ ڈیٹا لوڈ کریں',
};

export function getTranslations(lang: AppLanguage) {
  return lang === 'ur' ? ur : en;
}

export function formatCurrency(amount: number): string {
  return `PKR ${Math.round(amount).toLocaleString('en-US')}`;
}

export function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const now = new Date();
  const diffMin = Math.floor((now.getTime() - date.getTime()) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
