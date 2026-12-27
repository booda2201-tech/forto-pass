import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';

import { CountUpDirective } from '../count-up.directive';
import { PassStateService } from '../pass-state.service';
import { UsageInput, YearCost, money, yearCost } from '../pass.data';
import { RevealDirective } from '../reveal.directive';

/** "How much would I save?" A year of the visitor's own usage, paid as usual vs. with the pass. */
@Component({
  selector: 'app-desk-calculator',
  standalone: true,
  imports: [CountUpDirective, RevealDirective],
  templateUrl: './desk-calculator.component.html',
  styleUrl: './desk-calculator.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class DeskCalculatorComponent {
  protected readonly state = inject(PassStateService);
  protected readonly money = money;

  protected readonly washMax = 8;

  /** Weekly wash: a typical member, and enough for the membership to beat paying per visit. */
  protected readonly washes = signal(4);
  protected readonly chemical = signal(false);
  protected readonly inspection = signal(false);

  /** Loya's plan, once it has answered with the benefit prices the calculator compares. */
  protected readonly plan = computed(() => (this.state.calcStatus() === 'ready' ? this.state.plan() : null));

  private readonly usage = computed<UsageInput>(() => ({
    washesPerMonth: this.washes(),
    chemical: this.chemical(),
    inspection: this.inspection(),
  }));

  protected readonly current = computed<YearCost>(() => {
    const plan = this.plan();
    return plan ? yearCost(plan, this.usage()) : { regular: 0, member: 0, savings: 0 };
  });

  protected readonly savings = computed(() => Math.max(0, this.current().savings));
  protected readonly percent = computed(() => {
    const c = this.current();
    return c.regular > 0 ? Math.max(0, Math.round((c.savings / c.regular) * 100)) : 0;
  });
  /** Width of the "with Forto Pass" bar next to the full "as usual" bar. */
  protected readonly memberBar = computed(() => {
    const c = this.current();
    return c.regular > 0 ? Math.min(100, Math.max(6, (c.member / c.regular) * 100)) : 100;
  });

  protected readonly washFill = computed(() => (this.washes() / this.washMax) * 100);

  protected onWashes(event: Event): void {
    this.washes.set(Number((event.target as HTMLInputElement).value));
  }

  protected washLabel(n: number): string {
    if (n === 0) return 'مش بغسل عندكم';
    if (n === 1) return 'مرة في الشهر';
    if (n === 2) return 'مرتين في الشهر';
    if (n === 4) return 'كل أسبوع';
    return `${n} مرات في الشهر`;
  }
}
