import { ChangeDetectionStrategy, Component, signal } from '@angular/core';

import { PASS_FAQ } from '../pass.data';

/** The FAQ, short: one question open at a time. */
@Component({
  selector: 'app-plan-faq',
  standalone: true,
  templateUrl: './plan-faq.component.html',
  styleUrl: './plan-faq.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class PlanFaqComponent {
  protected readonly faq = PASS_FAQ;
  protected readonly open = signal<number | null>(null);

  protected toggle(i: number): void {
    this.open.update((o) => (o === i ? null : i));
  }
}
