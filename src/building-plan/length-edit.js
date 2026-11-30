import { parseBuildingPlanLength } from 'form0-core';

/**
 * Typing a length (step 4, 4a): one edit, from the click on its pill to Enter, Esc or Tab. It
 * holds what was typed and which end stays, and turns each keystroke into core's `set_length`
 * preview (T9: the plan follows as in a drag; a refusal is core's, reported by the controller).
 * It knows nothing of the DOM: the canvas draws from it, the field types into it, and anything
 * else that measures (a laser meter later) can call `type` and `apply` the same way.
 */
export class LengthEdit {
  /**
   * @param {{
   *   controller: { previewLength: Function, applyLength: Function, clearPreview: Function },
   *   presentation?: { parseLength?: Function, measurementSystem?: string, locale?: string },
   *   roomId: string,
   *   dimension: { key: string, ends: { from: object, to: object, keep: 'from' | 'to',
   *     movable: { from: boolean, to: boolean } } },
   *   text: string,
   *   metres: number,
   * }} options `text`: the pill's, shown first; `metres`: the length as it is
   */
  constructor({ controller, presentation, roomId, dimension, text, metres }) {
    this.controller = controller;
    this.presentation = presentation;
    this.roomId = roomId;
    this.dimension = dimension;
    this.key = dimension.key;
    this.initial = text;
    this.metres = metres;
    this.text = text;
    this.keep = dimension.ends.keep;
    /** 'ready' (unchanged, or a preview core took), 'invalid' (not a length), 'refused' (core). */
    this.status = 'ready';
    this.value = null;
    this.example = null;
  }

  /** Whether the end that stays now could move instead (its mark can be clicked to swap). */
  get canSwap() {
    return Boolean(this.dimension.ends.movable[this.keep]);
  }

  /** Whether what was typed is what the pill showed (nothing moves, whichever end stays). */
  get unchanged() {
    return this.text.trim() === this.initial.trim();
  }

  /** What was typed, previewed. */
  type(text) {
    this.text = String(text ?? '');
    this.value = null;
    this.example = null;
    if (this.unchanged) {
      this.status = 'ready';
      this.controller.clearPreview({ clearIssues: true });
      return this;
    }
    const parsed = this.parse(this.text);
    if (parsed.error) {
      this.status = 'invalid';
      this.example = parsed.example;
      this.controller.clearPreview({ clearIssues: true });
      return this;
    }
    // The length as it is, typed again: nothing to do.
    if (Math.abs(parsed.value - this.metres) < 1e-9) {
      this.status = 'ready';
      this.controller.clearPreview({ clearIssues: true });
      return this;
    }
    this.value = parsed.value;
    const result = this.controller.previewLength(this.command());
    this.status = result?.status === 'ready' ? 'ready' : 'refused';
    return this;
  }

  /** The other end stays (T1: its mark clicked), when it can move. */
  swap() {
    if (!this.canSwap) return false;
    this.keep = this.keep === 'from' ? 'to' : 'from';
    this.type(this.text);
    return true;
  }

  /**
   * Applies what was typed, as one undo step. True when the edit is over (applied, or nothing
   * changed); false when it stays open (not a length, or refused).
   */
  async apply() {
    if (this.status !== 'ready') return false;
    if (this.value == null) {
      this.controller.clearPreview({ clearIssues: true });
      return true;
    }
    const result = await this.controller.applyLength(this.command());
    if (result) return true;
    this.status = 'refused';
    return false;
  }

  cancel() {
    this.controller.clearPreview({ clearIssues: true });
  }

  /** The command core runs (`set_length`, by ids; the floor is the controller's). */
  command() {
    const { from, to } = this.dimension.ends;
    return { roomId: this.roomId, from, to, keep: this.keep, length: this.value };
  }

  parse(text) {
    if (typeof this.presentation?.parseLength === 'function')
      return this.presentation.parseLength(text);
    return parseBuildingPlanLength(text, {
      measurementSystem: this.presentation?.measurementSystem,
      locale: this.presentation?.locale,
    });
  }
}
