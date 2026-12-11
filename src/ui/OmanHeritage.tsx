// Omani heritage ornaments for the interface (original line art, no national emblems):
//  - FortBand: the stepped crenellation (sharafat) that crowns Omani forts such as Nizwa, Bahla and Jabreen;
//  - StarRosette: the eight-point star (khatam) of carved Omani doors and plasterwork;
//  - OmanSkyline: a fort tower, a falaj palm grove, a dhow under sail and a modern plant stack – heritage and industry.
import type { CSSProperties } from 'react';

export function FortBand({ className = '', style }: { className?: string; style?: CSSProperties }) {
  return <div className={`fort-band ${className}`} style={style} aria-hidden />;
}

export function StarRosette({ size = 18, className = '' }: { size?: number; className?: string }) {
  return (
    <svg className={`star-rosette ${className}`} width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path d="M12 1.5 15 6.3 20.5 4.9 19.1 10.4 23.5 12 19.1 13.6 20.5 19.1 15 17.7 12 22.5 9 17.7 3.5 19.1 4.9 13.6 0.5 12 4.9 10.4 3.5 4.9 9 6.3Z" fill="currentColor" opacity="0.9" />
      <circle cx="12" cy="12" r="3.2" fill="var(--panel, #fff)" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" />
    </svg>
  );
}

export function OmanSkyline({ className = '' }: { className?: string }) {
  return (
    <svg className={`oman-skyline ${className}`} viewBox="0 0 1200 120" preserveAspectRatio="xMidYMax meet" aria-hidden>
      <g fill="currentColor">
        {/* dunes / ground */}
        <path d="M0 112 C120 100 220 104 320 110 S520 116 640 108 S880 98 1000 106 S1140 114 1200 108 V120 H0Z" opacity="0.35" />
        {/* palm grove */}
        {[[70, 1], [104, 0.85], [138, 1.1]].map(([x, s], k) => (
          <g key={k} transform={`translate(${x} ${112 - 56 * s}) scale(${s})`}>
            <path d="M14 56 C13 40 13 24 15 8" stroke="currentColor" strokeWidth="3" fill="none" />
            <path d="M15 8 C5 6 -2 10 -6 18 C2 12 9 11 15 10Z M15 8 C25 5 32 9 36 17 C28 11 21 10 15 10Z M15 8 C10 0 3 -2 -4 0 C4 2 10 5 15 9Z M15 8 C21 0 29 -1 34 2 C27 2 20 5 15 9Z M15 8 C14 2 16 -4 20 -7 C18 -1 17 3 15 9Z" />
          </g>
        ))}
        {/* fort: round tower with stepped crenellation, curtain wall, gate arch */}
        <g transform="translate(250 30)">
          <path d="M0 82 V34 H6 V28 H12 V34 H18 V28 H24 V34 H30 V28 H36 V34 H42 V28 H48 V34 H54 V28 H60 V34 H66 V82Z" />
          <path d="M66 82 V50 H72 V45 H78 V50 H84 V45 H90 V50 H96 V45 H102 V50 H108 V45 H114 V50 H120 V45 H126 V50 H132 V45 H138 V50 H144 V82Z" />
          <path d="M144 82 V20 H150 V13 H156 V20 H162 V13 H168 V20 H174 V13 H180 V20 H186 V13 H192 V20 H198 V82Z" />
          <path d="M96 82 V66 Q105 54 114 66 V82Z" fill="var(--bg, #fff)" />
          <rect x="28" y="46" width="6" height="10" rx="3" fill="var(--bg, #fff)" />
          <rect x="168" y="32" width="6" height="10" rx="3" fill="var(--bg, #fff)" />
        </g>
        {/* dhow under lateen sail */}
        <g transform="translate(560 54)">
          <path d="M0 40 H110 L96 54 H18Z" />
          <path d="M44 40 V-6" stroke="currentColor" strokeWidth="2.5" />
          <path d="M44 -6 C66 4 82 20 88 38 H46Z" opacity="0.8" />
          <path d="M18 -2 L44 -6 L46 38 C34 26 24 12 18 -2Z" opacity="0.55" />
          <path d="M-10 58 C20 54 60 60 130 56" stroke="currentColor" strokeWidth="2" fill="none" opacity="0.5" />
        </g>
        {/* modern plant: column, stack, tank */}
        <g transform="translate(860 18)">
          <rect x="0" y="20" width="16" height="74" rx="3" />
          <rect x="30" y="0" width="9" height="94" />
          <path d="M28 0 H41 V-3 H28Z" />
          <rect x="54" y="52" width="58" height="42" rx="20" />
          <rect x="124" y="38" width="22" height="56" />
          <path d="M120 38 H150 L135 28Z" />
          <path d="M16 60 H54 M16 70 H124" stroke="currentColor" strokeWidth="2" />
        </g>
        {/* minaret and dome */}
        <g transform="translate(1040 22)">
          <rect x="0" y="22" width="12" height="68" />
          <path d="M-3 22 H15 L6 6Z" />
          <path d="M6 6 V0" stroke="currentColor" strokeWidth="2" />
          <path d="M24 90 V62 Q52 22 80 62 V90Z" />
          <path d="M52 32 V24" stroke="currentColor" strokeWidth="2" />
        </g>
      </g>
    </svg>
  );
}

/** Arabic page titles shown under the English title (bilingual headings, Omani style). */
export const PAGE_AR: Record<string, string> = {
  home: 'الرئيسية والمشاريع',
  guide: 'الدليل والمصطلحات',
  saved: 'المشاريع المحفوظة والمقارنة',
  dashboard: 'لوحة النتائج التنفيذية',
  recommendations: 'توصيات الذكاء الاصطناعي',
  assistant: 'مساعد المشروع',
  reports: 'إعداد التقرير',
  capex: 'النفقات الرأسمالية',
  opex: 'النفقات التشغيلية',
  financial: 'التحليل المالي',
  tax: 'الضرائب والأنظمة',
  sensitivity: 'الحساسية والمخاطر',
  market: 'تحليل السوق',
  locations: 'مقارنة المواقع',
  renewable: 'الطاقة المتجددة',
  technical: 'الجوانب الفنية والهندسية',
  pfd: 'مخطط سير العملية',
  layout: 'مخطط المصنع والمساحة',
  database: 'قاعدة البيانات الاقتصادية العُمانية',
  validation: 'التحقق بمشاريع حقيقية',
  sources: 'المصادر والتحقق',
  settings: 'الإعدادات',
  advanced: 'المدخلات المتقدمة',
  setup: 'بيانات المشروع',
  simulation: 'ربط المحاكاة',
};
