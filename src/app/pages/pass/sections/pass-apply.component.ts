import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { PassCardComponent } from '../pass-card/pass-card.component';
import { PassStateService } from '../pass-state.service';
import { money } from '../pass.data';
import { PlanBenefitsComponent } from './plan-benefits.component';

/** Signed in, no Forto subscription yet: the one plan, its benefits and one confirm button. */
@Component({
  selector: 'app-pass-apply',
  standalone: true,
  imports: [PassCardComponent, PlanBenefitsComponent],
  templateUrl: './pass-apply.component.html',
  styleUrl: './pass-apply.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class PassApplyComponent {
  protected readonly state = inject(PassStateService);
  protected readonly money = money;
}
