import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { times } from '../forto-pass-api.service';
import { MemberBenefit } from '../forto-pass.models';
import { PassStateService } from '../pass-state.service';
import { formatDate, money } from '../pass.data';

/** The numbers a discount tile leads with: "20%" + "خصم", "100" + "ج.م خصم", "∞" + "استخدام". */
interface TileValue {
  big: string;
  unit: string;
}

/** "9 استخدامات", "استخدام واحد", "12 استخدام". */
function uses(n: number): string {
  if (n === 1) return 'استخدام واحد';
  if (n === 2) return 'استخدامان';
  return n <= 10 ? `${n} استخدامات` : `${n} استخدام`;
}

/**
 * "مزايا باقتي" on phones: the limited-quantity benefits as full-width featured cards, the
 * discounts as a two-column bento. View only; the numbers are Loya's own.
 */
@Component({
  selector: 'app-member-benefits-mobile',
  standalone: true,
  imports: [NgTemplateOutlet],
  templateUrl: './member-benefits-mobile.component.html',
  styleUrl: './member-benefits-mobile.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class MemberBenefitsMobileComponent {
  protected readonly state = inject(PassStateService);
  protected readonly formatDate = formatDate;

  protected readonly featured = computed(() => this.state.benefits().filter((b) => b.kind === 'free'));
  protected readonly tiles = computed(() => this.state.benefits().filter((b) => b.kind !== 'free'));

  /** A real balance (not just the plan's limits). */
  protected hasBalance(b: MemberBenefit): boolean {
    return !b.fromPlan && b.remaining != null;
  }

  /** Share of the allowance still left, 0-100 (0 when nothing is left). */
  protected leftPercent(b: MemberBenefit): number {
    if (b.remaining == null || !b.limit) return 0;
    return Math.min(100, Math.max(0, (b.remaining / b.limit) * 100));
  }

  protected tileValue(b: MemberBenefit): TileValue {
    if (b.kind === 'percentage' && b.percentage != null) return { big: `${Math.round(b.percentage)}%`, unit: 'خصم' };
    if (b.kind === 'fixed' && b.fixedAmount != null) return { big: money(b.fixedAmount), unit: 'ج.م خصم' };
    if (b.kind === 'special' && b.specialPrice != null) return { big: money(b.specialPrice), unit: 'ج.م' };
    if (b.unlimited) return { big: '∞', unit: 'استخدام' };
    if (b.limit != null) return { big: `${b.limit}`, unit: 'استخدام' };
    return { big: '—', unit: '' };
  }

  /** The quiet line under a tile's name. */
  protected tileNote(b: MemberBenefit): string {
    if (b.unlimited) return 'استخدام غير محدود';
    if (this.hasBalance(b)) return `متبقي ${b.remaining}${b.limit != null ? ` من ${b.limit}` : ''}`;
    if (b.limit != null) return `${times(b.limit)}${b.periodLabel ? ` ${b.periodLabel}` : ''}`;
    return b.periodLabel ?? '';
  }

  /** The line under a featured card's bar: "متبقي 9 استخدامات • طول مدة الاشتراك". */
  protected featuredNote(b: MemberBenefit): string {
    const parts: string[] = [];
    if (b.unlimited) parts.push('استخدام غير محدود');
    else if (this.hasBalance(b)) parts.push(`متبقي ${uses(b.remaining!)}`);
    else if (b.limit != null) parts.push(times(b.limit));
    if (b.periodLabel) parts.push(b.periodLabel);
    return parts.join(' • ');
  }

  protected retry(): void {
    const id = this.state.subscription()?.id;
    if (id != null) this.state.loadDetails(id);
  }
}
