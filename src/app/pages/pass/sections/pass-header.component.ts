import { ChangeDetectionStrategy, Component } from '@angular/core';

import { whatsappLink } from '../../../core/site.config';

/** Top bar (52px): the FORTO PASS logo, and a round WhatsApp button. */
@Component({
  selector: 'app-pass-header',
  standalone: true,
  templateUrl: './pass-header.component.html',
  styleUrl: './pass-header.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class PassHeaderComponent {
  protected readonly whatsapp = whatsappLink('مرحباً فورتو، عندي استفسار عن Forto Pass.');
}
