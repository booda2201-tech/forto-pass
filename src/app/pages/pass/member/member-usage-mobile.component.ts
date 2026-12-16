import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { PassStateService } from '../pass-state.service';

const DAY_MONTH = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long' });
const FULL = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });

function format(fmt: Intl.DateTimeFormat, iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : fmt.format(d);
}

/** "سجل الاستهلاك والزيارات" on phones: a metric strip and a grouped activity list (newest first). View only. */
@Component({
  selector: 'app-member-usage-mobile',
  standalone: true,
  templateUrl: './member-usage-mobile.component.html',
  styleUrl: './member-usage-mobile.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class MemberUsageMobileComponent {
  protected readonly state = inject(PassStateService);

  protected readonly records = computed(() => this.state.details()?.usage ?? []);
  private readonly counted = computed(() => this.records().filter((r) => r.tone !== 'cancelled'));

  /** Loya's totals when it sends them; otherwise counted from the history. */
  protected readonly totalUses = computed(() => this.state.details()?.totalUses ?? this.counted().reduce((n, r) => n + (r.quantity ?? 1), 0));
  protected readonly totalVisits = computed(
    () => this.state.details()?.totalVisits ?? new Set(this.counted().map((r) => `${r.date?.slice(0, 10) ?? r.key}|${r.branchName ?? ''}`)).size,
  );
  protected readonly lastVisit = computed(() => this.state.details()?.lastVisitAt ?? this.counted().find((r) => r.date)?.date ?? null);

  protected short(iso: string | null | undefined): string {
    return format(DAY_MONTH, iso);
  }

  protected full(iso: string | null | undefined): string {
    return format(FULL, iso);
  }
}
