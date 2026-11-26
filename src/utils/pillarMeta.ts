import { Pillar } from '../types';

export interface PillarMeta {
  id: Pillar;
  labelVi: string;
  labelEn: string;
  shortLabel: string;
  descriptionVi: string;
  badgeClass: string;
  accentBgClass: string;
}

export const PILLAR_META: Record<Pillar, PillarMeta> = {
  work: {
    id: 'work',
    labelVi: 'Công việc',
    labelEn: 'Work',
    shortLabel: 'Work',
    descriptionVi: 'Daily standup, báo cáo tiến độ, họp team và đề xuất giải pháp.',
    badgeClass:
      'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800',
    accentBgClass: 'bg-teal-600',
  },
  vietnam: {
    id: 'vietnam',
    labelVi: 'Việt Nam & Đời sống',
    labelEn: 'Vietnam',
    shortLabel: 'Vietnam',
    descriptionVi: 'Ẩm thực đường phố, cà phê sữa đá, Tết và nhịp sống Sài Gòn.',
    badgeClass:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    accentBgClass: 'bg-amber-600',
  },
  church: {
    id: 'church',
    labelVi: 'Hội thánh & Kết nối',
    labelEn: 'Church',
    shortLabel: 'Church',
    descriptionVi: 'Đón tiếp bạn quốc tế/giáo sĩ, thông công và chia sẻ đức tin tự nhiên.',
    badgeClass:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    accentBgClass: 'bg-emerald-600',
  },
};

export const PILLAR_ORDER: Pillar[] = ['work', 'vietnam', 'church'];
