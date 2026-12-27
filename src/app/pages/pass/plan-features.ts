import { benefitsFromPlan, times } from './forto-pass-api.service';
import { BenefitKind } from './forto-pass.models';
import { benefitValue } from './member/member-format';
import { PassPlan } from './pass.data';

/** One line of "what the plan gives you", as the entry screen and the plan sheet show it. */
export interface PlanFeature {
  key: string;
  name: string;
  kind: BenefitKind | null;
  /** "15%", "مجاناً", "200 ج.م"; empty when the benefit has no headline value. */
  value: string;
  /** "مرتين في الشهر", "بدون حد"; null when Loya sets no limit. */
  note: string | null;
  description: string | null;
}

/**
 * The plan's benefits from the Loya API. Until the browser has the API's answer (and in the
 * prerendered HTML) the fallback plan's own lists stand in, so the screen is never empty.
 */
export function planFeatures(plan: PassPlan): PlanFeature[] {
  if (plan.benefits.length) {
    return benefitsFromPlan(plan).map((b) => ({
      key: b.key,
      name: b.name,
      kind: b.kind,
      value: benefitValue(b),
      note: b.unlimited ? 'بدون حد' : b.limit != null ? `${times(b.limit)}${b.periodLabel ? ` ${b.periodLabel}` : ''}` : null,
      description: b.description,
    }));
  }
  return [
    ...plan.included.map((text, i): PlanFeature => ({ key: `i${i}`, name: text, kind: 'free', value: 'مجاناً', note: null, description: null })),
    ...plan.specials.map((s, i): PlanFeature => ({
      key: `s${i}`,
      name: s.label,
      kind: 'special',
      value: `${s.member} ج.م`,
      note: `بدل ${s.regular} ج.م`,
      description: null,
    })),
    ...plan.discounts.map((d, i): PlanFeature => ({ key: `d${i}`, name: d.label, kind: 'percentage', value: `${d.value}%`, note: null, description: null })),
  ];
}

/** The few benefits worth a badge: the biggest discounts and the free services, alternating. */
export function planHighlights(features: readonly PlanFeature[], max = 4): PlanFeature[] {
  const discounts = features
    .filter((f) => f.kind === 'percentage' || f.kind === 'special')
    .sort((a, b) => parseFloat(b.value) - parseFloat(a.value));
  const others = features.filter((f) => f.kind !== 'percentage' && f.kind !== 'special');
  const picked: PlanFeature[] = [];
  for (let i = 0; picked.length < max && (i < discounts.length || i < others.length); i++) {
    const d = discounts[i];
    const o = others[i];
    if (d && picked.length < max) picked.push(d);
    if (o && picked.length < max) picked.push(o);
  }
  return picked;
}
