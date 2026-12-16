import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { PassStateService } from '../pass-state.service';
import { MemberBenefitsComponent } from '../member/member-benefits.component';
import { DeskMemberCardComponent } from './desk-member-card.component';
import { MemberUsageComponent } from '../member/member-usage.component';

/** State 4: the member dashboard (active, suspended or expired). View only. */
@Component({
  selector: 'app-desk-member',
  standalone: true,
  imports: [DeskMemberCardComponent, MemberBenefitsComponent, MemberUsageComponent],
  templateUrl: './desk-member.component.html',
  styleUrl: './desk-member.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class DeskMemberComponent {
  protected readonly state = inject(PassStateService);
  protected readonly status = computed(() => this.state.memberSubscription()?.status ?? 'unknown');
  protected readonly ended = computed(() => this.status() === 'expired' || this.status() === 'terminated');
}
