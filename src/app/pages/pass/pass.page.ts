import { ChangeDetectionStrategy, Component, DestroyRef, Injector, afterNextRender, inject, signal } from '@angular/core';

import { injectIsBrowser } from '../../core/platform';
import { PassDesktopComponent } from './desktop/desk-page.component';
import { PassMobileComponent } from './mobile/pass-mobile.component';
import { PassStateService } from './pass-state.service';

/** Phones and below: the QR walk-in app. Wider screens: the full landing page and member portal. */
const MOBILE_QUERY = '(max-width: 768px)';

/**
 * Forto Pass. The page owns the state (PassStateService) and picks the layout: the desktop
 * landing / portal above 768px, the mobile app at or below it.
 *
 * The server and the first browser render both draw the two layouts (CSS shows only the matching
 * one), so the prerendered HTML is right for any screen and hydration matches. Once the browser
 * knows its width, the layout that is not shown is removed, and it follows the width after that.
 */
@Component({
  selector: 'app-pass-page',
  standalone: true,
  imports: [PassDesktopComponent, PassMobileComponent],
  providers: [PassStateService],
  templateUrl: './pass.page.html',
  styleUrl: './pass.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class PassPage {
  private readonly state = inject(PassStateService);

  protected readonly layout = signal<'both' | 'mobile' | 'desktop'>('both');
  /** Scroll reveals only hide content where a browser is there to show it again (not in the prerendered HTML). */
  protected readonly js = injectIsBrowser();

  constructor() {
    // Starts at once in the browser; the server renders the fallback plan and never calls the APIs.
    this.state.load();

    const destroyRef = inject(DestroyRef);
    afterNextRender(
      () => {
        const query = window.matchMedia(MOBILE_QUERY);
        const apply = () => this.layout.set(query.matches ? 'mobile' : 'desktop');
        apply();
        query.addEventListener('change', apply);
        destroyRef.onDestroy(() => query.removeEventListener('change', apply));
      },
      { injector: inject(Injector) },
    );
  }
}
