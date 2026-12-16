import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { SITE } from '../../../core/site.config';
import { PassStateService } from '../pass-state.service';

/** Brand bar over every view of the page (the site's navbar is hidden here on purpose). */
@Component({
  selector: 'app-desk-header',
  standalone: true,
  templateUrl: './desk-header.component.html',
  styleUrl: './desk-header.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class DeskHeaderComponent {
  protected readonly state = inject(PassStateService);
  protected readonly phoneHref = SITE.phoneHref;
}
