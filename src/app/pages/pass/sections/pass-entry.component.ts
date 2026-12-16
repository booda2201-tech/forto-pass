import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, viewChild } from '@angular/core';

import { PassCardComponent } from '../pass-card/pass-card.component';
import { PassStateService } from '../pass-state.service';
import { PassFormComponent } from './pass-form.component';
import { PlanDrawerComponent } from './plan-drawer.component';

/**
 * The guest's whole screen (QR walk-in): a short title, the sign-up / sign-in card and the plan
 * drawer. While a field has the keyboard the drawer slides away, so it can never sit on the
 * submit button; it comes back a moment after the last field loses focus.
 */
@Component({
  selector: 'app-pass-entry',
  standalone: true,
  imports: [PassCardComponent, PassFormComponent, PlanDrawerComponent],
  templateUrl: './pass-entry.component.html',
  styleUrl: './pass-entry.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class PassEntryComponent {
  protected readonly state = inject(PassStateService);
  private readonly form = viewChild.required(PassFormComponent);

  /** A text field has focus (so, on a phone, the keyboard is up). */
  protected readonly typing = signal(false);
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected onFocusIn(event: FocusEvent): void {
    const el = event.target as HTMLElement | null;
    if (!el || !/^(INPUT|TEXTAREA)$/.test(el.tagName)) return;
    clearTimeout(this.timer);
    this.typing.set(true);
  }

  protected onFocusOut(): void {
    clearTimeout(this.timer);
    // Moving from one field to the next must not make the drawer flicker back in.
    this.timer = setTimeout(() => this.typing.set(false), 280);
  }

  protected focusForm(): void {
    this.form().focusFirst();
  }
}
