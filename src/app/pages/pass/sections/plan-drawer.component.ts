import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, computed, effect, inject, input, output, signal, viewChild } from '@angular/core';

import { injectIsBrowser } from '../../../core/platform';
import { PassCardComponent } from '../pass-card/pass-card.component';
import { PassStateService } from '../pass-state.service';
import { money } from '../pass.data';
import { PassCalculatorComponent } from './pass-calculator.component';
import { PlanBenefitsComponent } from './plan-benefits.component';
import { PlanFaqComponent } from './plan-faq.component';

/** Fraction of a gesture that decides it: past this many px (or this fast) the sheet follows the finger's direction. */
const OPEN_DISTANCE = 60;
const CLOSE_DISTANCE = 80;
const FLICK_SPEED = 0.5; // px per ms

/**
 * The plan, peeking from the bottom of the entry screen (guests only). Collapsed: name, price and
 * the top benefits as badges. Expanded (tap, drag, or Enter): the card, every benefit, the savings
 * calculator and the FAQ, with a sticky "subscribe" button that closes it and focuses the form.
 */
@Component({
  selector: 'app-plan-drawer',
  standalone: true,
  imports: [PassCardComponent, PlanBenefitsComponent, PassCalculatorComponent, PlanFaqComponent],
  templateUrl: './plan-drawer.component.html',
  styleUrl: './plan-drawer.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'close()' },
})
export class PlanDrawerComponent {
  protected readonly state = inject(PassStateService);
  private readonly isBrowser = injectIsBrowser();
  protected readonly money = money;
  protected readonly plan = this.state.plan;

  /** Slid out of sight while a field has the keyboard (the entry screen sets it). */
  readonly tucked = input(false);
  /** "اشترك الآن": the sheet has closed, put the cursor in the form. */
  readonly joined = output<void>();

  protected readonly open = signal(false);
  protected readonly dragging = signal(false);
  private readonly dragY = signal(0);

  private readonly sheet = viewChild.required<ElementRef<HTMLElement>>('sheet');
  private readonly head = viewChild.required<ElementRef<HTMLElement>>('head');

  protected readonly transform = computed(() => {
    if (this.tucked() && !this.open()) return 'translateY(calc(100% + 1.5rem))';
    const base = this.open() ? '0px' : 'calc(100% - var(--fp-peek))';
    return `translateY(calc(${base} + ${this.dragY()}px))`;
  });

  private startY = 0;
  private startAt = 0;
  private moved = false;
  private range = 0;
  private lastUp = -Infinity;

  constructor() {
    // The page behind must not scroll under the sheet.
    effect(() => {
      const open = this.open();
      if (this.isBrowser) document.documentElement.classList.toggle('fp-sheet-open', open);
    });
    inject(DestroyRef).onDestroy(() => {
      if (this.isBrowser) document.documentElement.classList.remove('fp-sheet-open');
    });
  }

  protected toggle(): void {
    this.open.update((o) => !o);
  }

  close(): void {
    if (this.open()) this.open.set(false);
  }

  /** The sticky button: close the sheet, then the form takes the cursor. */
  protected join(): void {
    this.open.set(false);
    this.joined.emit();
  }

  // Drag / tap on the head ------------------------------------------------------------------------

  protected onDown(e: PointerEvent): void {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    this.startY = e.clientY;
    this.startAt = e.timeStamp;
    this.moved = false;
    this.range = Math.max(0, this.sheet().nativeElement.offsetHeight - this.head().nativeElement.offsetHeight);
    this.dragging.set(true);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }

  protected onMove(e: PointerEvent): void {
    if (!this.dragging()) return;
    const dy = e.clientY - this.startY;
    if (!this.moved && Math.abs(dy) < 6) return;
    this.moved = true;
    // Closed: can only be pulled up (negative). Open: only pushed down.
    this.dragY.set(this.open() ? Math.min(this.range, Math.max(0, dy)) : Math.max(-this.range, Math.min(0, dy)));
  }

  protected onUp(e: PointerEvent): void {
    if (!this.dragging()) return;
    this.lastUp = performance.now();
    this.dragging.set(false);
    const dy = this.dragY();
    this.dragY.set(0);
    if (!this.moved) {
      this.toggle();
      return;
    }
    const speed = dy / Math.max(1, e.timeStamp - this.startAt);
    if (this.open()) {
      if (dy > CLOSE_DISTANCE || speed > FLICK_SPEED) this.open.set(false);
    } else if (-dy > OPEN_DISTANCE || speed < -FLICK_SPEED) {
      this.open.set(true);
    }
  }

  protected onCancel(): void {
    this.dragging.set(false);
    this.dragY.set(0);
  }

  /** Screen reader activation: a click with no pointer gesture before it (a tap is already handled in onUp). */
  protected onClick(): void {
    if (performance.now() - this.lastUp > 600) this.toggle();
  }
}
