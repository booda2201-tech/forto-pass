import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { PassMemberComponent } from '../member/pass-member.component';
import { PassPendingComponent } from '../member/pass-pending.component';
import { PassStateService } from '../pass-state.service';
import { PassApplyComponent } from '../sections/pass-apply.component';
import { PassEntryComponent } from '../sections/pass-entry.component';
import { PassHeaderComponent } from '../sections/pass-header.component';

/**
 * Forto Pass on phones (max-width 768px): the QR walk-in app. One screen at a time, chosen by
 * PassStateService.view(): guests get the entry card + plan drawer, members the app shell, and in
 * between the "request sent" and "confirm your request" screens.
 */
@Component({
  selector: 'app-pass-mobile',
  standalone: true,
  imports: [PassHeaderComponent, PassEntryComponent, PassApplyComponent, PassPendingComponent, PassMemberComponent],
  templateUrl: './pass-mobile.component.html',
  styleUrl: './pass-mobile.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PassMobileComponent {
  protected readonly state = inject(PassStateService);
}
