import { raisePlanEvent } from '../../src/building-plan/plan-page.js';

/** What core's plan code tells (`tell`), on a canvas object of a test's own: the page's events. */
export function tellPage(name, detail) {
  raisePlanEvent(this.canvas, name, detail);
}
