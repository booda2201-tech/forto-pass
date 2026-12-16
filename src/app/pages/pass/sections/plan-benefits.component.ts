import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { PassStateService } from '../pass-state.service';

/** Every benefit of the plan, one row each, straight from the Loya plan (fallback plan until it answers). */
@Component({
  selector: 'app-plan-benefits',
  standalone: true,
  templateUrl: './plan-benefits.component.html',
  styleUrl: './plan-benefits.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class PlanBenefitsComponent {
  protected readonly state = inject(PassStateService);
}
