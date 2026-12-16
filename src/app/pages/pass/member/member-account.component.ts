import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { whatsappLink } from '../../../core/site.config';
import { PassStateService } from '../pass-state.service';
import { formatDate } from '../pass.data';
import { statusLabel, statusTone } from './member-format';

/** "حسابي": the member's data, the subscription in one glance, and sign out. */
@Component({
  selector: 'app-member-account',
  standalone: true,
  templateUrl: './member-account.component.html',
  styleUrl: './member-account.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class MemberAccountComponent {
  protected readonly state = inject(PassStateService);
  protected readonly formatDate = formatDate;
  protected readonly whatsapp = whatsappLink('أهلاً فورتو، عندي استفسار عن اشتراكي في Forto Pass.');

  protected readonly sub = this.state.memberSubscription;
  protected readonly tone = computed(() => statusTone(this.sub()?.status ?? 'unknown'));
  protected readonly status = computed(() => {
    const s = this.sub();
    return s ? statusLabel(s.status, s.statusRaw) : '';
  });
  protected readonly initial = computed(() => (this.state.user()?.fullName ?? '').trim().charAt(0));
}
