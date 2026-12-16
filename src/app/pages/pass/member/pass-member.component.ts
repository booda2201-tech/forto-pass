import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { injectIsBrowser } from '../../../core/platform';
import { MemberTab, PassStateService } from '../pass-state.service';
import { MemberAccountComponent } from './member-account.component';
import { MemberBenefitsMobileComponent } from './member-benefits-mobile.component';
import { MemberCardComponent } from './member-card.component';
import { MemberUsageMobileComponent } from './member-usage-mobile.component';

interface TabDef {
  id: MemberTab;
  label: string;
  /** SVG path data (24x24, stroked). */
  icon: string;
}

/** The member app: a header greeting, the active tab, and a fixed 4-tab bottom bar. View only. */
@Component({
  selector: 'app-pass-member',
  standalone: true,
  imports: [MemberCardComponent, MemberBenefitsMobileComponent, MemberUsageMobileComponent, MemberAccountComponent],
  templateUrl: './pass-member.component.html',
  styleUrl: './pass-member.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class PassMemberComponent {
  protected readonly state = inject(PassStateService);
  private readonly isBrowser = injectIsBrowser();

  protected readonly tabs: readonly TabDef[] = [
    { id: 'card', label: 'كارتي', icon: 'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18M7 15h4' },
    { id: 'benefits', label: 'المزايا', icon: 'M3 9h18v4H3zM5 13h14v7H5zM12 9v11M12 9S10.5 4 7.5 4a2.5 2.5 0 0 0 0 5M12 9s1.5-5 4.5-5a2.5 2.5 0 0 1 0 5' },
    { id: 'usage', label: 'السجل', icon: 'M12 7v5l3 2M21 12a9 9 0 1 1-3-6.7M21 4v4h-4' },
    { id: 'account', label: 'حسابي', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0' },
  ];

  protected readonly tab = this.state.memberTab;
  protected readonly activeIndex = computed(() => Math.max(0, this.tabs.findIndex((t) => t.id === this.tab())));
  protected readonly status = computed(() => this.state.memberSubscription()?.status ?? 'unknown');
  protected readonly ended = computed(() => this.status() === 'expired' || this.status() === 'terminated');

  protected select(tab: MemberTab): void {
    if (tab === this.tab()) return;
    this.tab.set(tab);
    if (this.isBrowser) window.scrollTo({ top: 0 });
  }
}
