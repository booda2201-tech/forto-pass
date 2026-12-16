import { ChangeDetectionStrategy, Component, DestroyRef, Injector, afterNextRender, computed, inject, signal } from '@angular/core';

import { LOYA_CONFIG } from '../../../core/api/loya.config';
import { PassLeadService } from '../../../core/pass-lead.service';
import { SITE } from '../../../core/site.config';
import { SUBSCRIPTION_STATUS_LABEL } from '../forto-pass.models';
import { PassStateService } from '../pass-state.service';
import { formatDate, money } from '../pass.data';
import { PlanBenefitsComponent } from '../sections/plan-benefits.component';

/** How often the screen re-reads the subscription by itself, so it flips as soon as the cashier activates it. */
const POLL_MS = 15_000;

const TIME = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit' });

/** A request is with the branch: the order number to show the cashier, and a button that flips the screen once it is active. */
@Component({
  selector: 'app-pass-pending',
  standalone: true,
  imports: [PlanBenefitsComponent],
  templateUrl: './pass-pending.component.html',
  styleUrl: './pass-pending.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class PassPendingComponent {
  protected readonly state = inject(PassStateService);
  private readonly leads = inject(PassLeadService);

  protected readonly site = SITE;
  protected readonly money = money;
  protected readonly formatDate = formatDate;

  protected readonly sub = this.state.subscription;

  /** The visitor pressed the button: show what it found. */
  protected readonly pressed = signal(false);

  protected readonly reference = computed(() => {
    const s = this.sub();
    return s?.reference ?? (s?.id != null ? String(s.id) : null) ?? this.state.sentRequest()?.reference ?? null;
  });

  /** What the cashier looks up: the order number, else the phone the account was made with. */
  protected readonly orderNo = computed(() => this.reference() ?? this.state.user()?.phoneNumber ?? null);
  protected readonly orderIsPhone = computed(() => this.reference() == null);

  protected readonly planName = computed(() => this.sub()?.planName ?? this.state.plan().name);
  protected readonly price = computed(() => this.sub()?.price ?? (this.state.plan().id != null ? this.state.plan().price : null));

  protected readonly statusLabel = computed(() => {
    const s = this.sub();
    if (!s) return SUBSCRIPTION_STATUS_LABEL.pending;
    return s.status === 'unknown' && s.statusRaw ? s.statusRaw : SUBSCRIPTION_STATUS_LABEL[s.status];
  });

  protected readonly checkedTime = computed(() => {
    const at = this.state.checkedAt();
    return at ? TIME.format(new Date(at)) : '';
  });

  protected readonly whatsapp = computed(() => {
    const user = this.state.user();
    const plan = this.state.plan();
    return this.leads.whatsappUrl({
      name: user?.fullName ?? '',
      phone: user?.phoneNumber ?? '',
      carBrand: this.state.car(),
      carModel: '',
      planName: this.planName(),
      price: this.price(),
      period: plan.period,
      planId: this.sub()?.planId ?? LOYA_CONFIG.fortoPlanId,
      orderId: this.reference(),
    });
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(
      () => {
        const refresh = () => {
          if (!this.state.refreshing()) this.state.refreshAccount(true);
        };
        const timer = setInterval(() => {
          if (document.visibilityState === 'visible') refresh();
        }, POLL_MS);
        const onVisible = () => {
          if (document.visibilityState === 'visible') refresh();
        };
        document.addEventListener('visibilitychange', onVisible);
        destroyRef.onDestroy(() => {
          clearInterval(timer);
          document.removeEventListener('visibilitychange', onVisible);
        });
      },
      { injector: inject(Injector) },
    );
  }

  protected check(): void {
    this.pressed.set(true);
    this.state.refreshAccount(true);
  }
}
