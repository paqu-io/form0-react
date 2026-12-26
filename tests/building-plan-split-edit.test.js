import { describe, expect, it, vi } from 'vitest';
import { SplitEdit } from 'form0-core/building-plan/canvas/internals';

// Step 4, 4e (T8, SP2 to SP5, 2026-11-30): a split at a typed distance, nothing of the DOM (a
// laser meter could type it too). Placed on a row 4 m long (canvas units 0..400 at 100 a metre),
// at 1.5 m from its 0 end: the distance from that end is typed, or from the other after Tab;
// each value previewed through core, Enter splits there.

const target = {
  wallId: 'w',
  start: { x: 0, y: 0 },
  end: { x: 400, y: 0 },
  offset: 1.5,
  length: 4,
};
const editWith = (previews = () => ({ status: 'ready' }), applied = { status: 'applied' }) => {
  const controller = {
    previewSplit: vi.fn((id, { offset }) => previews(offset)),
    splitWall: vi.fn(async () => applied),
    clearPreview: vi.fn(),
  };
  return { edit: new SplitEdit({ controller, target }), controller };
};

describe('a split at a typed distance (4e)', () => {
  it('opens on the distance from the 0 end; typing moves the mark, previewed', () => {
    const { edit, controller } = editWith();
    expect(edit.text).toBe('1.50');
    expect(edit.point).toEqual({ x: 150, y: 0 });
    edit.type('2.25');
    expect(edit.offset).toBe(2.25);
    expect(edit.point).toEqual({ x: 225, y: 0 });
    expect(controller.previewSplit).toHaveBeenLastCalledWith('w', { offset: 2.25 });
    expect(edit.status).toBe('ready');
  });

  it('Tab measures from the other end, the mark kept; typing then counts from there', () => {
    const { edit } = editWith();
    const before = edit.key;
    edit.swap();
    expect(edit.from).toBe('end');
    expect(edit.text).toBe('2.50');
    expect(edit.key).not.toBe(before);
    edit.type('1');
    expect(edit.offset).toBe(3);
    edit.swap();
    expect(edit.text).toBe('3.00');
  });

  it('refused by core (inside a door): stays open; not a length: says so', async () => {
    const { edit, controller } = editWith((offset) =>
      offset > 2
        ? { status: 'conflict', issues: [{ code: 'opening_crosses_cut' }] }
        : { status: 'ready' }
    );
    edit.type('2.5');
    expect(edit.status).toBe('refused');
    expect(await edit.apply()).toBe(false);
    expect(controller.splitWall).not.toHaveBeenCalled();
    edit.type('abc');
    expect(edit.status).toBe('invalid');
    expect(edit.example).toBe('4.20');
  });

  it('Enter splits at the mark, one edit', async () => {
    const { edit, controller } = editWith();
    edit.type('1.2');
    expect(await edit.apply()).toBe(true);
    expect(controller.splitWall).toHaveBeenCalledWith('w', { offset: 1.2 });
  });
});
