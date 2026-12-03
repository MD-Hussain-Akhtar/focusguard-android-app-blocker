export interface SimulatedApp {
  packageName: string;
  name: string;
  category: 'Video' | 'Social' | 'Messaging' | 'Browser' | 'Streaming';
  accent: string;
  monogram: string;
  isCommonDistraction: boolean;
}

export interface SimSchedule {
  id: string;
  name: string;
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
  daysOfWeek: number[]; // 1 = Mon .. 7 = Sun
  isEnabled: boolean;
}

export interface SimPermissions {
  usageAccess: boolean;
  overlay: boolean;
  accessibility: boolean;
  deviceAdmin: boolean;
}

export interface BiometricChallenge {
  title: string;
  subtitle: string;
  onSuccess: () => void;
  onCancel?: () => void;
}

export const INSTALLED_SIM_APPS: SimulatedApp[] = [
  {
    packageName: 'com.google.android.youtube',
    name: 'YouTube',
    category: 'Video',
    accent: '#EF4444',
    monogram: 'YT',
    isCommonDistraction: true
  },
  {
    packageName: 'com.instagram.android',
    name: 'Instagram',
    category: 'Social',
    accent: '#E1306C',
    monogram: 'IG',
    isCommonDistraction: true
  },
  {
    packageName: 'com.facebook.katana',
    name: 'Facebook',
    category: 'Social',
    accent: '#2563EB',
    monogram: 'FB',
    isCommonDistraction: true
  },
  {
    packageName: 'com.snapchat.android',
    name: 'Snapchat',
    category: 'Social',
    accent: '#EAB308',
    monogram: 'SC',
    isCommonDistraction: true
  },
  {
    packageName: 'com.twitter.android',
    name: 'X (Twitter)',
    category: 'Social',
    accent: '#64748B',
    monogram: 'X',
    isCommonDistraction: true
  },
  {
    packageName: 'com.zhiliaoapp.musically',
    name: 'TikTok',
    category: 'Video',
    accent: '#06B6D4',
    monogram: 'TT',
    isCommonDistraction: true
  },
  {
    packageName: 'com.reddit.frontpage',
    name: 'Reddit',
    category: 'Social',
    accent: '#F97316',
    monogram: 'RD',
    isCommonDistraction: true
  },
  {
    packageName: 'com.discord',
    name: 'Discord',
    category: 'Messaging',
    accent: '#6366F1',
    monogram: 'DC',
    isCommonDistraction: false
  },
  {
    packageName: 'com.netflix.mediaclient',
    name: 'Netflix',
    category: 'Streaming',
    accent: '#DC2626',
    monogram: 'NF',
    isCommonDistraction: false
  },
  {
    packageName: 'tv.twitch.android.app',
    name: 'Twitch',
    category: 'Streaming',
    accent: '#9333EA',
    monogram: 'TW',
    isCommonDistraction: false
  },
  {
    packageName: 'com.whatsapp',
    name: 'WhatsApp',
    category: 'Messaging',
    accent: '#16A34A',
    monogram: 'WA',
    isCommonDistraction: false
  },
  {
    packageName: 'com.android.chrome',
    name: 'Chrome',
    category: 'Browser',
    accent: '#3B82F6',
    monogram: 'CH',
    isCommonDistraction: false
  }
];

export const DEFAULT_BLOCKED_PACKAGES: string[] = [
  'com.google.android.youtube',
  'com.instagram.android',
  'com.facebook.katana',
  'com.snapchat.android',
  'com.twitter.android',
  'com.zhiliaoapp.musically'
];

export const DEFAULT_SCHEDULES: SimSchedule[] = [
  {
    id: 'study-default',
    name: 'Study Time',
    startHour: 9,
    startMinute: 0,
    endHour: 14,
    endMinute: 0,
    daysOfWeek: [1, 2, 3, 4, 5],
    isEnabled: true
  },
  {
    id: 'sleep-default',
    name: 'Sleep Time',
    startHour: 22,
    startMinute: 30,
    endHour: 6,
    endMinute: 30,
    daysOfWeek: [1, 2, 3, 4, 5, 6, 7],
    isEnabled: false
  }
];

export const DAY_ITEMS = [
  { day: 1, short: 'M', full: 'Mon' },
  { day: 2, short: 'T', full: 'Tue' },
  { day: 3, short: 'W', full: 'Wed' },
  { day: 4, short: 'T', full: 'Thu' },
  { day: 5, short: 'F', full: 'Fri' },
  { day: 6, short: 'S', full: 'Sat' },
  { day: 7, short: 'S', full: 'Sun' }
];

export function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatClock12(hour24: number, minute: number): string {
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const h12 = hour24 === 0 ? 12 : hour24 > 12 ? hour24 - 12 : hour24;
  return `${h12}:${String(minute).padStart(2, '0')} ${period}`;
}
