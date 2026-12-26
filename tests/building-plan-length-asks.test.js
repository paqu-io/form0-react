import { describe, expect, it, vi } from 'vitest';
import { LengthEdit } from 'form0-core/building-plan/canvas/internals';

// Step 4, 4d-3b (F6, 2026-11-30): a typed length core would ask about (it cuts through a door or
// window: "Keep the previous layout, or confirm this position and remove the opening") isn't a
// refusal. The field isn't red and core's question is in the status line; Enter applies through
// the controller, which asks as it does after a drag; a declined question leaves the field open
// with the value, a press elsewhere drops it (as a refused one).

const asks = {
  status: 'conflict',
  issues: [
    { code: 'opening_cut_requires_confirmation', message: 'This edit cuts through Door 1.' },
  ],
};
const refused = { status: 'conflict', issues: [{ code: 'opening_overlap', message: 'No.' }] };
const dimension = {
  key: 'k',
  ends: {
    from: { kind: 'free_wall', faceId: 'w', end: 'start' },
    to: { kind: 'free_wall', faceId: 'w', end: 'end' },
    keep: 'from',
    movable: { from: true, to: true },
  },
};
const editWith = (preview, applied) => {
  const controller = {
    previewLength: vi.fn(() => preview),
    applyLength: vi.fn(async () => applied),
    clearPreview: vi.fn(),
  };
  const edit = new LengthEdit({
    controller,
    roomId: 'r',
    dimension,
    text: '2.00',
    metres: 2,
  });
  return { edit, controller };
};

describe('a typed length core would ask about (4d-3b)', () => {
  it('is not refused: Enter applies, the controller asks', async () => {
    const { edit, controller } = editWith(asks, { status: 'applied' });
    edit.type('0.9');
    expect(edit.status).toBe('asks');
    expect(await edit.apply()).toBe(true);
    expect(controller.applyLength).toHaveBeenCalledWith(expect.objectContaining({ length: 0.9 }));
  });

  it('declined: the field stays open with the value, still asking', async () => {
    const { edit } = editWith(asks, null);
    edit.type('0.9');
    expect(await edit.apply()).toBe(false);
    expect(edit.status).toBe('asks');
  });

  it('any other conflict is a refusal, as before', async () => {
    const { edit, controller } = editWith(refused, null);
    edit.type('0.9');
    expect(edit.status).toBe('refused');
    expect(await edit.apply()).toBe(false);
    expect(controller.applyLength).not.toHaveBeenCalled();
  });
});
