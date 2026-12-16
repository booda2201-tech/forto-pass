import { ChangeDetectionStrategy, Component, DestroyRef, Injector, afterNextRender, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';

import { AnalyticsService } from '../../../core/analytics.service';
import { LOYA_CONFIG } from '../../../core/api/loya.config';
import { PassLeadService, latinDigits, normalizeEgyptianMobile } from '../../../core/pass-lead.service';
import { injectIsBrowser } from '../../../core/platform';
import { loyaErrorMessage, loyaServerMessage } from '../loya-json';
import { AuthTab, ExistingAccountLoginError, PassStateService } from '../pass-state.service';
import { money } from '../pass.data';

function egyptianMobile(control: AbstractControl): ValidationErrors | null {
  const value = String(control.value ?? '').trim();
  return !value || normalizeEgyptianMobile(value) ? null : { mobile: true };
}

/** What Loya says when the phone or the email is already an account. */
const EXISTS = /exist|already|taken|duplicate|مسجل|موجود|مستخدم|مرتبط/i;
const MENTIONS_EMAIL = /e-?mail|إيميل|ايميل|بريد/i;

/**
 * The one card of the entry screen: a segmented toggle between "اشتراك جديد" (sign up + send the
 * subscription request) and "عضو حالي" (sign in). Plain inputs only, no <select>.
 */
@Component({
  selector: 'app-pass-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './pass-form.component.html',
  styleUrl: './pass-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class PassFormComponent {
  protected readonly state = inject(PassStateService);
  protected readonly plan = this.state.plan;
  private readonly leads = inject(PassLeadService);
  private readonly analytics = inject(AnalyticsService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly isBrowser = injectIsBrowser();

  protected readonly money = money;
  protected readonly tab = this.state.authTab;
  protected readonly showPassword = signal(false);

  protected readonly loginForm = this.fb.nonNullable.group({
    identifier: ['', [Validators.required, Validators.maxLength(120)]],
    password: ['', [Validators.required]],
  });

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(60)]],
    phone: ['', [Validators.required, egyptianMobile]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    password: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(64)]],
    model: ['', [Validators.maxLength(80)]],
  });

  protected readonly loginSubmitted = signal(false);
  protected readonly submitted = signal(false);
  protected readonly sending = signal(false);
  protected readonly error = signal<string | null>(null);
  /** Sign-up said the phone / email is already an account: the card offers the sign-in tab. */
  protected readonly accountExists = signal(false);
  /** What the sign-in tab is pre-filled with when the visitor takes that offer. */
  private existingIdentifier = '';

  constructor() {
    // The card preview in the plan sheet shows the name as it is typed.
    this.form.controls.name.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
      this.state.previewHolder.set(value.trim().split(/\s+/).slice(0, 2).join(' '));
    });
  }

  protected invalid(name: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || this.submitted());
  }

  protected loginInvalid(name: keyof typeof this.loginForm.controls): boolean {
    const c = this.loginForm.controls[name];
    return c.invalid && (c.touched || this.loginSubmitted());
  }

  // Tabs ----------------------------------------------------------------------------------------

  protected selectTab(tab: AuthTab): void {
    this.tab.set(tab);
    this.error.set(null);
    this.accountExists.set(false);
  }

  /** Arrow keys move between the two tabs (WAI-ARIA tabs pattern; RTL, so both arrows just toggle). */
  protected onTabKey(event: KeyboardEvent): void {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next: AuthTab = this.tab() === 'login' ? 'register' : 'login';
    this.selectTab(next);
    if (this.isBrowser) document.getElementById(`pass-tab-${next}`)?.focus();
  }

  /** "تسجيل الدخول بهذا الحساب": the sign-in tab, with the phone / email already in its field. */
  protected switchToLogin(): void {
    this.loginForm.controls.identifier.setValue(this.existingIdentifier || this.form.controls.phone.value.trim());
    this.loginForm.controls.password.reset('');
    this.loginSubmitted.set(false);
    this.selectTab('login');
    this.focusAfterRender('pass-login-password');
  }

  /** The plan sheet's "اشترك الآن": show the sign-up tab and put the cursor in its first field. */
  focusFirst(): void {
    if (!this.isBrowser) return;
    if (this.tab() === 'register') {
      document.getElementById('pass-name')?.focus();
      return;
    }
    this.selectTab('register');
    this.focusAfterRender('pass-name');
  }

  private focusAfterRender(id: string): void {
    if (!this.isBrowser) return;
    afterNextRender(() => document.getElementById(id)?.focus(), { injector: this.injector });
  }

  // Submit --------------------------------------------------------------------------------------

  protected submitLogin(): void {
    this.loginSubmitted.set(true);
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      const firstBad = (['identifier', 'password'] as const).find((k) => this.loginForm.controls[k].invalid);
      if (firstBad && this.isBrowser) document.getElementById(`pass-login-${firstBad}`)?.focus();
      return;
    }
    if (this.sending()) return;

    const v = this.loginForm.getRawValue();
    const raw = latinDigits(v.identifier.trim());
    const emailOrPhone = normalizeEgyptianMobile(raw) ?? raw;
    this.sending.set(true);
    this.error.set(null);
    this.state
      .login(emailOrPhone, v.password)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.sending.set(false);
          this.loginForm.reset();
          this.loginSubmitted.set(false);
          this.analytics.track('login', { method: 'loya', location: 'pass_page' });
          this.scrollToTop();
        },
        error: (err: unknown) => {
          this.sending.set(false);
          const wrongCredentials = err instanceof HttpErrorResponse && (err.status === 401 || err.status === 400) && !loyaServerMessage(err);
          this.error.set(
            wrongCredentials ? 'الإيميل أو رقم الموبايل أو كلمة المرور مش صح.' : loyaErrorMessage(err, 'مش قادرين نسجّل دخولك دلوقتي.'),
          );
        },
      });
  }

  protected submit(): void {
    this.submitted.set(true);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      const firstBad = Object.keys(this.form.controls).find((k) => this.form.get(k)?.invalid);
      if (firstBad) {
        this.analytics.trackFormError('forto_pass', firstBad, 'invalid');
        if (this.isBrowser) document.getElementById(`pass-${firstBad}`)?.focus();
      }
      return;
    }
    if (this.sending()) return;

    const v = this.form.getRawValue();
    const name = v.name.trim().replace(/\s+/g, ' ');
    const phone = normalizeEgyptianMobile(v.phone)!;
    const email = v.email.trim();
    const car = v.model.trim();
    this.existingIdentifier = phone;
    this.sending.set(true);
    this.error.set(null);
    this.accountExists.set(false);

    this.state
      .register({ fullName: name, phoneNumber: phone, email, password: v.password }, car)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ requested, existingAccount }) => this.finishRequest(requested, existingAccount, { name, phone, carModel: car }),
        error: (err: unknown) => {
          this.sending.set(false);
          const loginErr = err instanceof ExistingAccountLoginError ? err.reason : null;
          if (loginErr) {
            // The account exists and the password typed here is not its password.
            const wrongPassword =
              loginErr instanceof HttpErrorResponse && (loginErr.status === 401 || loginErr.status === 400) && !loyaServerMessage(loginErr);
            this.accountExists.set(true);
            this.error.set(
              wrongPassword
                ? 'الرقم أو الإيميل ده مسجّل عندنا قبل كده، وكلمة المرور مش هي اللي الحساب متسجل بيها.'
                : loyaErrorMessage(loginErr, 'الرقم أو الإيميل ده مسجّل عندنا قبل كده.'),
            );
            return;
          }
          const message = loyaErrorMessage(err, 'مش قادرين نعمل حسابك دلوقتي. جرّب تاني.');
          const exists = (err instanceof HttpErrorResponse && err.status === 409) || EXISTS.test(message);
          if (exists) this.existingIdentifier = MENTIONS_EMAIL.test(message) && !/phone|موبايل|هاتف|رقم/i.test(message) ? email : phone;
          this.error.set(exists ? 'الرقم أو الإيميل ده مسجّل عندنا قبل كده.' : message);
          this.accountExists.set(exists);
        },
      });
  }

  private finishRequest(requested: boolean, existingAccount: boolean, lead: { name: string; phone: string; carModel: string }): void {
    this.sending.set(false);
    const plan = this.plan();
    this.analytics.track(existingAccount ? 'login' : 'sign_up', { method: 'loya', location: 'pass_page' });
    if (requested) {
      this.analytics.track('generate_lead', { method: 'forto_pass_loya', location: 'pass_page', value: plan.price });
      const reference = this.state.sentRequest()?.reference ?? null;
      this.leads
        .submit(
          this.leads.build({
            ...lead,
            carBrand: '',
            planName: plan.name,
            price: plan.price,
            period: plan.period,
            planId: LOYA_CONFIG.fortoPlanId,
            orderId: reference,
          }),
        )
        .subscribe();
    }
    this.form.reset();
    this.submitted.set(false);
    this.state.previewHolder.set('');
    this.scrollToTop();
  }

  private scrollToTop(): void {
    if (this.isBrowser) requestAnimationFrame(() => window.scrollTo({ top: 0 }));
  }
}
