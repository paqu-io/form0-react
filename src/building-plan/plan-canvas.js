import { PlanView } from 'form0-core/building-plan/canvas';
import { ownsPlanKeyboard } from './plan-keyboard.js';
import { PLAN_PAGE, raisePlanEvents } from './plan-page.js';

// The canvas last touched: Esc dismisses its refusal, and no other canvas's (a plan page under a
// dialog keeps its own message).
let activeCanvas = null;

/**
 * The building plan on the web: core's `PlanView` in a container, on a canvas element sized to it,
 * with the page's mouse, pen, touch, wheel and keys.
 */
export class BuildingPlanCanvas extends PlanView {
  constructor({ container, ...options }) {
    super(options);
    this.container = container;
    // The view a double-click opens an entry on, while it runs ('front'), for `focusRow`.
    this.openingFrom = null;
    this.buildUI();
    raisePlanEvents(this);
    this.attachEvents();
    this.start();
  }

  destroy() {
    super.destroy();
    this.canvas?.removeEventListener('pointercancel', this.boundPointerCancel);
    this.canvas?.removeEventListener('lostpointercapture', this.boundLostCapture);
    window.removeEventListener('keydown', this.boundGestureKey, true);
    window.removeEventListener('keyup', this.boundGestureKeyUp, true);
    if (activeCanvas === this) activeCanvas = null;
    window.removeEventListener('resize', this.boundResizeHandler);
    this.pixelRatioQuery?.removeEventListener?.('change', this.boundPixelRatioChange);
    this.pixelRatioQuery = null;
    if (this.resizeObserver) {
      try {
        this.resizeObserver.disconnect();
      } catch (err) {
        console.error('[BuildingPlan] Resize observer disconnect error', err);
      }
      this.resizeObserver = null;
    }
    if (this.canvas) {
      this.canvas.removeEventListener('pointerdown', this.boundMouseDown);
      this.canvas.removeEventListener('pointermove', this.boundMouseMove);
      this.canvas.removeEventListener('pointerup', this.boundMouseUp);
      this.canvas.removeEventListener('dblclick', this.boundDoubleClick);
      this.canvas.removeEventListener('mouseleave', this.boundMouseLeave);
      this.canvas.removeEventListener('wheel', this.boundWheelHandler);
    }
  }

  buildUI() {
    this.container.innerHTML = '';
    this.container.classList.add('building-plan-canvas-wrapper');

    this.canvasContainer = document.createElement('div');
    this.canvasContainer.className = 'building-plan-canvas-container';

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'building-plan-canvas';
    this.ctx = this.canvas.getContext('2d');
    this.canvasContainer.appendChild(this.canvas);
    this.container.appendChild(this.canvasContainer);

    this.boundResizeHandler = () => this.resizeCanvas();
    window.addEventListener('resize', this.boundResizeHandler);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.resizeCanvas());
      this.resizeObserver.observe(this.canvasContainer);
    }
    this.watchPixelRatio();

    this.resizeCanvas();
    this.updateCursor();
  }

  /** A pointer event as core's gestures take it: in screen pixels from the canvas's top left. */
  pointerOf(event) {
    const { left, top } = this.canvas.getBoundingClientRect();
    const { pointerId, pointerType, button, clientX, clientY, shiftKey, altKey } = event;
    const [x, y] = [clientX - left, clientY - top];
    return { pointerId, pointerType, button, x, y, shiftKey, altKey };
  }

  attachEvents() {
    this.canvas.style.touchAction = 'none';
    this.boundMouseDown = (event) => {
      const { pointerId } = event;
      this.pointerDown(this.pointerOf(event));
      const pressed = this.activePointerId === pointerId;
      if (pressed) activeCanvas = this;
      // A pan is the plan's: the page neither scrolls nor selects text.
      if (this.questionPan?.pointerId === pointerId || (pressed && this.isPanning))
        event.preventDefault();
    };
    this.boundMouseMove = (event) => this.pointerMove(this.pointerOf(event));
    this.boundMouseUp = (event) => this.pointerUp(this.pointerOf(event));
    this.boundDoubleClick = () => this.doubleClick();
    this.boundMouseLeave = () => this.pointerLeave();
    this.boundPointerCancel = () => this.pointerCancel();
    this.boundLostCapture = () => {
      if (this.activePointerId != null) this.pointerCancel();
    };
    this.boundGestureKey = (event) => {
      // Only the top dialog's plan: Esc in a Rooms entry is not the Floor entry's under it.
      if (!ownsPlanKeyboard(this.canvas) || this.dragKey(event)) return;
      if (event.key !== 'Escape' || !this.escapeKey({ dismisses: activeCanvas === this })) return;
      event.preventDefault();
      event.stopPropagation();
    };
    this.boundGestureKeyUp = (event) => this.dragKey(event);
    this.boundWheelHandler = (event) => {
      // The page doesn't scroll under the plan.
      event.preventDefault();
      const { x, y } = this.pointerOf(event);
      this.wheelZoom({ x, y }, event.deltaY);
    };

    this.canvas.addEventListener('pointercancel', this.boundPointerCancel);
    this.canvas.addEventListener('lostpointercapture', this.boundLostCapture);
    window.addEventListener('keydown', this.boundGestureKey, true);
    window.addEventListener('keyup', this.boundGestureKeyUp, true);
    this.canvas.addEventListener('pointerdown', this.boundMouseDown);
    this.canvas.addEventListener('pointermove', this.boundMouseMove);
    this.canvas.addEventListener('pointerup', this.boundMouseUp);
    this.canvas.addEventListener('dblclick', this.boundDoubleClick);
    this.canvas.addEventListener('mouseleave', this.boundMouseLeave);
    this.canvas.addEventListener('wheel', this.boundWheelHandler, { passive: false });
  }

  /**
   * Sizes the bitmap to the canvas as shown, at the screen's density: the canvas's own box, as the
   * pointer's (`pointerOf`), since its container's has a border too.
   */
  resizeCanvas() {
    const { width, height } = this.canvas.getBoundingClientRect();
    this.setSize(width, height, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
  }

  /** Re-sizes the bitmap when the screen density changes (another monitor, browser zoom). */
  watchPixelRatio() {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    this.pixelRatioQuery?.removeEventListener?.('change', this.boundPixelRatioChange);
    this.boundPixelRatioChange ??= () => {
      this.resizeCanvas();
      this.watchPixelRatio();
    };
    this.pixelRatioQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    this.pixelRatioQuery.addEventListener?.('change', this.boundPixelRatioChange);
  }
}

// What core's plan code asks of the page.
Object.assign(BuildingPlanCanvas.prototype, PLAN_PAGE);
