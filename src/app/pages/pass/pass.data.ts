import { SubscriptionPlanBenefitDto } from './forto-pass.models';

/**
 * The Forto Pass page's shapes and fixed copy. The plan, its price and benefits come from the Loya
 * API. FALLBACK_PLAN only fills the prerendered HTML until the browser has Loya's answer.
 */

export interface PlanDiscount {
  label: string;
  /** Percent off, 0-100. */
  value: number;
}

/** A service the membership sells at a special price. */
export interface PlanSpecial {
  label: string;
  regular: number;
  member: number;
}

/** Everyday price vs. the member's price for one calculator line. */
export interface ServiceRate {
  name: string;
  regular: number;
  member: number;
}

/** What the calculator needs to price a year of visits with the membership. */
export interface PlanMath {
  wash: ServiceRate | null;
  oil: ServiceRate | null;
  chemical: ServiceRate | null;
  /** Free inspections included in the year. */
  checks: number;
  checkName: string | null;
  /** Everyday inspection price; 0 when Loya does not send one. */
  checkPrice: number;
}

export interface PassPlan {
  /** Loya plan id; null for FALLBACK_PLAN, which can't be subscribed to. */
  id: number | null;
  name: string;
  /** Printed on the membership card. */
  cardLabel: string;
  tagline: string;
  /** Price for the whole period, EGP. */
  price: number;
  /** Length of the membership. */
  durationDays: number;
  /** "سنة", "شهر", ... as in "ج.م / سنة". */
  period: string;
  badge?: string;
  featured?: boolean;
  included: string[];
  discounts: PlanDiscount[];
  specials: PlanSpecial[];
  math: PlanMath;
  /** The benefits as Loya sent them (the member dashboard falls back to these). */
  benefits: SubscriptionPlanBenefitDto[];
}

export const FOUNDERS_LIMIT = 50;

/** Forto's annual membership as the prerendered HTML shows it, before the browser loads it from Loya. */
export const FALLBACK_PLAN: PassPlan = {
  id: null,
  name: 'عضوية فورتو السنوية',
  cardLabel: 'ANNUAL',
  tagline: 'عضوية فورتو السنوية بأسعار خاصة لخدمات غسيل السيارات وتغيير الزيت والفلتر، وفحص مجاني واحد قبل البيع أو الشراء خلال الاشتراك.',
  price: 3000,
  durationDays: 365,
  period: 'سنة',
  included: ['فحص السيارة قبل البيع والشراء (مرة طول مدة الاشتراك)'],
  discounts: [],
  specials: [
    { label: 'غسيل داخلي وخارجي', regular: 400, member: 300 },
    { label: 'تغيير زيت وفلتر', regular: 300, member: 200 },
    { label: 'غسيل كيماوي', regular: 3000, member: 1970 },
  ],
  math: {
    wash: { name: 'غسيل داخلي وخارجي', regular: 400, member: 300 },
    oil: { name: 'تغيير زيت وفلتر', regular: 300, member: 200 },
    chemical: { name: 'غسيل كيماوي', regular: 3000, member: 1970 },
    checks: 1,
    checkName: 'فحص السيارة قبل البيع والشراء',
    checkPrice: 0,
  },
  benefits: [],
};

/** A Forto service and its everyday price (EGP), from the Forto API. */
export interface ServicePrice {
  name: string;
  price: number;
}

/**
 * Everyday prices the calculator compares a membership against. A line is null when the Forto API
 * has no priced service for it, and the calculator then leaves that line out.
 */
export interface CalcPrices {
  wash: ServicePrice | null;
  checkup: ServicePrice | null;
  /** Average of the priced maintenance services (oil change, brakes, ...). */
  maintenance: ServicePrice | null;
  protection: ServicePrice | null;
  bodywork: ServicePrice | null;
}

export function hasAnyPrice(p: CalcPrices): boolean {
  return Object.values(p).some((v) => v != null);
}

export interface UsageInput {
  washesPerMonth: number;
  chemical: boolean;
  inspection: boolean;
}

/** True when the plan has at least one priced line the calculator can compare. Oil is left out: its price depends on the car. */
export function hasCalcMath(plan: PassPlan): boolean {
  const m = plan.math;
  return !!(m.wash || m.chemical || (m.checks > 0 && m.checkPrice > 0));
}

export interface YearCost {
  regular: number;
  member: number;
  savings: number;
}

/** What a year of the membership costs (a monthly plan renewed for twelve months). */
export function yearlyPrice(plan: PassPlan): number {
  return plan.durationDays >= 360 ? plan.price : plan.price * (365 / plan.durationDays);
}

/** The price spread over months ("حوالي 575 ج.م في الشهر"); null for plans of two months or less. */
export function monthlyPrice(plan: PassPlan): number | null {
  return plan.durationDays > 62 ? plan.price / Math.round(plan.durationDays / 30.4) : null;
}

/** A year of the visitor's usage, paid as usual vs. paid with this membership. */
export function yearCost(plan: PassPlan, u: UsageInput): YearCost {
  const m = plan.math;
  const washes = u.washesPerMonth * 12;
  const washRegular = m.wash?.regular ?? 0;
  const washMember = m.wash?.member ?? washRegular;
  const chemicalRegular = u.chemical ? (m.chemical?.regular ?? 0) : 0;
  const chemicalMember = u.chemical ? (m.chemical?.member ?? chemicalRegular) : 0;
  const inspectRegular = u.inspection ? m.checkPrice : 0;
  const inspectMember = u.inspection ? (m.checks > 0 ? 0 : m.checkPrice) : 0;

  const regular = washes * washRegular + chemicalRegular + inspectRegular;
  const member = yearlyPrice(plan) + washes * washMember + chemicalMember + inspectMember;

  return { regular: Math.round(regular), member: Math.round(member), savings: Math.round(regular - member) };
}

/**
 * The subscription's life on the Loya API, one step each: subscribe/{planId} (pending), the
 * cashier's {id}/confirm after payment, subscription-cards/activate, and scan + redeem per visit
 * (renew at the end).
 */
export const PASS_STEPS = [
  {
    title: 'اختار باقتك وسجّل طلبك',
    text: 'املأ الفورم في أقل من دقيقة، وطلب اشتراكك بيتسجّل في السيستم برقم طلب وحالته «في انتظار التأكيد».',
  },
  {
    title: 'ادفع والفرع يأكد اشتراكك',
    text: 'تعالى فرع فورتو وقول رقم طلبك أو موبايلك. بعد الدفع الكاشير بيأكد الاشتراك، ومدة الباقة بتبدأ من اللحظة دي.',
  },
  {
    title: 'استلم كارتك متفعّل',
    text: 'كارت Forto Pass بيتفعّل بالكود بتاعه على اسمك ورقم موبايلك، فاشتراكك بيبقى مربوط بيه.',
  },
  {
    title: 'اعرض الكارت في كل زيارة',
    text: 'الكاشير بيعمل سكان للكارت ويشوف رصيد مزاياك، ويخصم الخدمة اللي استخدمتها. ولما المدة تخلص جدّد من الفرع.',
  },
] as const;

export const PASS_FAQ = [
  {
    q: 'الاشتراك بيتفعّل إمتى؟',
    a: `من اللحظة اللي الفرع بيأكد فيها اشتراكك بعد الدفع، ولحد آخر مدة الباقة. الطلب أونلاين بيثبّتلك سعر المؤسسين ومكانك في أول ${FOUNDERS_LIMIT} عربية، ومش بتدفع أي حاجة غير لما تيجي.`,
  },
  {
    q: 'الدفع بيكون إزاي؟',
    a: 'الدفع في الفرع بس، كاش أو بالكارت البنكي. مفيش أي دفع أونلاين، فبياناتك وفلوسك في أمان.',
  },
  {
    q: 'المزايا بتتحسب إزاي؟',
    a: 'كل ميزة في الباقة ليها عدد مرات محدد (في اليوم أو الأسبوع أو الشهر أو طول الاشتراك). في كل زيارة الكاشير بيعمل سكان للكارت ويخصم اللي استخدمته من رصيدك.',
  },
  {
    q: 'عرض المؤسسين ده لحد إمتى؟',
    a: `العرض لأول ${FOUNDERS_LIMIT} عربية تشترك بس. لما العدد يكمل، الاشتراك بيرجع لسعره العادي.`,
  },
] as const;

/** Suggestions for the car brand field (the visitor can still type any other brand). */
export const CAR_BRANDS: readonly { name: string; ar: string }[] = [
  { name: 'Hyundai', ar: 'هيونداي' },
  { name: 'Kia', ar: 'كيا' },
  { name: 'Toyota', ar: 'تويوتا' },
  { name: 'Nissan', ar: 'نيسان' },
  { name: 'Chevrolet', ar: 'شيفروليه' },
  { name: 'MG', ar: 'إم جي' },
  { name: 'Chery', ar: 'شيري' },
  { name: 'BYD', ar: 'بي واي دي' },
  { name: 'Mitsubishi', ar: 'ميتسوبيشي' },
  { name: 'Skoda', ar: 'سكودا' },
  { name: 'Renault', ar: 'رينو' },
  { name: 'Peugeot', ar: 'بيجو' },
  { name: 'Fiat', ar: 'فيات' },
  { name: 'Suzuki', ar: 'سوزوكي' },
  { name: 'Mercedes-Benz', ar: 'مرسيدس' },
  { name: 'BMW', ar: 'بي إم دبليو' },
  { name: 'Audi', ar: 'أودي' },
  { name: 'Volkswagen', ar: 'فولكس فاجن' },
  { name: 'Jeep', ar: 'جيب' },
  { name: 'Honda', ar: 'هوندا' },
  { name: 'Opel', ar: 'أوبل' },
  { name: 'Geely', ar: 'جيلي' },
  { name: 'Haval', ar: 'هافال' },
  { name: 'Jetour', ar: 'جيتور' },
  { name: 'Changan', ar: 'شانجان' },
  { name: 'Citroën', ar: 'ستروين' },
  { name: 'Mazda', ar: 'مازدا' },
  { name: 'Ford', ar: 'فورد' },
  { name: 'Seat', ar: 'سيات' },
  { name: 'Subaru', ar: 'سوبارو' },
  { name: 'Lada', ar: 'لادا' },
  { name: 'Proton', ar: 'بروتون' },
];

/** 12,900 -> "12,900" (Latin digits, as on the rest of the site). */
export function money(value: number): string {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value);
}

const DATE_FORMAT = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });

/** "14 ديسمبر 2026", or "—" when there is no date. */
export function formatDate(iso: string | null | undefined): string {
  return iso ? DATE_FORMAT.format(new Date(iso)) : '—';
}
