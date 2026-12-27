import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { PassCardComponent } from '../pass-card/pass-card.component';
import { PassStateService } from '../pass-state.service';
import { FOUNDERS_LIMIT } from '../pass.data';

@Component({
  selector: 'app-desk-hero',
  standalone: true,
  imports: [PassCardComponent],
  templateUrl: './desk-hero.component.html',
  styleUrl: './desk-hero.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class DeskHeroComponent {
  protected readonly state = inject(PassStateService);
  protected readonly limit = FOUNDERS_LIMIT;

  protected readonly perks = computed(() => {
    const plan = this.state.plan();
    const specials = plan.specials;
    return [
      { icon: 'wash', label: specials[0] ? `${specials[0].label} بسعر خاص` : 'غسيل بسعر خاص' },
      { icon: 'scan', label: plan.included[0] || 'فحص مجاني مع العضوية' },
      { icon: 'tag', label: specials[1] ? `${specials[1].label} بسعر خاص` : 'أسعار خاصة للأعضاء' },
      { icon: 'shield', label: specials[2] ? `${specials[2].label} بسعر خاص` : 'مزايا العضوية طول السنة' },
    ];
  });
}
