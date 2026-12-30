import React, { useState } from 'react';
import { keepsBuildingPlanFieldDraft, typeInBuildingPlanField } from 'form0-core';

/**
 * The text of one of the plan's own number fields, a length, a thickness or an area (2026-12-30).
 * What is typed stays as typed until the field is left, and only then reads as the plan writes it;
 * in a form in feet and inches it is text, `8' 10"`, as on the drawing. The field's value stays a
 * number of metres. Every other number field, and an application's own component for number
 * fields, goes on as before (`FieldRenderer`).
 * @param {{ presentation: object, field: object, value: unknown, enabled: boolean,
 *   onChange?: (metres: number | null) => void }} options `enabled`: false for any other field
 * @returns {{ text: string, inFeet: boolean, message: string | null,
 *   type: (text: string, unfinished: boolean) => void, leave: () => void } | null} `message`: the
 *   field was left on a text that is no length
 */
export function usePlanNumberField({ presentation, field, value, enabled, onChange }) {
  const [typed, setTyped] = useState(null);
  const draft = enabled ? keepsBuildingPlanFieldDraft(typed, value) : null;
  if (draft !== typed) setTyped(draft);
  if (!enabled) return null;

  const inFeet = presentation.readsFeet(field);
  return {
    inFeet,
    text: draft ? draft.text : presentation.fieldText(field, value),
    message: draft?.left ? presentation.unreadField(field) : null,
    type(text, unfinished) {
      if (!onChange) return;
      // A number box gives no text for one that is no number yet ("-", "1e").
      const read = (typing) => (unfinished ? undefined : presentation.readField(field, typing));
      const press = typeInBuildingPlanField(text, { value, draft, read });
      // Once said, the message stays until the text can be read.
      setTyped({ ...press.draft, left: Boolean(draft?.left && press.draft.unread) });
      if (press.changed) onChange(press.value);
    },
    // Left on a text that is no length, the field keeps it and says so; its value is the last one
    // that could be read.
    leave() {
      setTyped(inFeet && draft?.unread ? { ...draft, left: true } : null);
    },
  };
}

export function PlanNumberInput({ planNumber, onKeyDown, className, inputProps }) {
  return (
    <input
      type={planNumber.inFeet ? 'text' : 'number'}
      {...(planNumber.inFeet ? { spellCheck: false, autoCorrect: 'off' } : { step: 'any' })}
      value={planNumber.text}
      onChange={(event) =>
        planNumber.type(event.target.value, Boolean(event.target.validity?.badInput))
      }
      onKeyDown={onKeyDown}
      className={className}
      {...inputProps}
      onBlur={(event) => {
        planNumber.leave();
        inputProps?.onBlur?.(event);
      }}
    />
  );
}
