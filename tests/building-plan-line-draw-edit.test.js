import { describe, expect, it, vi } from 'vitest';
import { LineDrawEdit } from 'form0-core/building-plan/canvas/internals';

// Step 4, 4g-2 (T14, TD2 to TD7; 2026-12-01): a free wall or a room beam drawn by typing its
// length after its first end, nothing of the DOM (a laser meter could type it too). Its first
// end at (100, 100), canvas units at 100 a metre; the pointer gives the direction, core works
// out the end (`check`) and draws it (`create`), the edit holds the length typed.

const editWith = (checks) => {
  const target = {
    // Core's verdict and its end: `length` from the start towards the pointer.
    check: vi.fn((start, toward, length) => {
      const run = Math.hypot(toward.x - start.x, toward.y - start.y);
      const by = length == null ? 1 : (length * 100) / run;
      const end = {
        x: start.x + (toward.x - start.x) * by,
        y: start.y + (toward.y - start.y) * by,
      };
      return { ...((checks && checks(end)) || { status: 'ready' }), end };
    }),
    create: vi.fn(async () => ({ id: 'w' })),
    clear: vi.fn(),
  };
  const edit = new LineDrawEdit({
    kind: 'wall',
    roomId: 'r',
    target,
    gridSize: 100,
    start: { x: 100, y: 100 },
    pointer: { x: 100, y: 100 },
  });
  return { edit, target };
};

describe('a free wall or beam drawn by typing (4g-2)', () => {
  it('opens on its length, following the pointer until typed; nothing asked of core', () => {
    const { edit, target } = editWith();
    expect(edit.key).toBe('draw:wall:length');
    expect(edit.text).toBe('0.00');
    expect(edit.live).toBe(true);
    edit.point({ x: 400, y: 100 });
    expect(edit.text).toBe('3.00');
    expect(edit.end).toEqual({ x: 400, y: 100 });
    expect(target.check).not.toHaveBeenCalled();
  });

  it('a typed length is held, the pointer giving the direction; core gives the end', () => {
    const { edit, target } = editWith();
    edit.point({ x: 400, y: 100 });
    edit.type('2.5');
    expect(target.check).toHaveBeenLastCalledWith({ x: 100, y: 100 }, { x: 400, y: 100 }, 2.5);
    expect(edit.end).toEqual({ x: 350, y: 100 });
    edit.point({ x: 100, y: 500 });
    expect(edit.end).toEqual({ x: 100, y: 350 });
    expect(edit.text).toBe('2.5');
    expect(edit.live).toBe(false);
  });

  it('with the pointer on its first end, a typed length goes to the right', () => {
    const { edit, target } = editWith();
    edit.type('2');
    expect(target.check).toHaveBeenLastCalledWith({ x: 100, y: 100 }, { x: 200, y: 100 }, 2);
    expect(edit.end).toEqual({ x: 300, y: 100 });
  });

  it('Enter draws what is shown; with nothing to draw yet, nothing', async () => {
    const { edit, target } = editWith();
    expect(await edit.apply()).toBeNull();
    expect(target.create).not.toHaveBeenCalled();
    edit.point({ x: 100, y: 400 });
    edit.type('1.5');
    expect(await edit.apply()).toEqual({ id: 'w' });
    expect(target.create).toHaveBeenCalledWith({ x: 100, y: 100 }, { x: 100, y: 250 });
  });

  it('refused: stays open; turned, asked again; not a length: says so; Tab does nothing', async () => {
    const { edit, target } = editWith((end) =>
      end.x > 450 ? { status: 'conflict', issues: [{ code: 'free_wall_outside_room' }] } : null
    );
    edit.point({ x: 400, y: 100 });
    edit.type('4');
    expect(edit.status).toBe('refused');
    expect(await edit.apply()).toBeNull();
    expect(target.create).not.toHaveBeenCalled();
    edit.point({ x: 100, y: 400 });
    expect(edit.status).toBe('ready');
    expect(edit.swap()).toBe(false);
    edit.type('abc');
    expect(edit.status).toBe('invalid');
    expect(edit.example).toBe('4.20');
  });

  it('a refused draw with nothing typed: the pointer moving it, core is asked again', async () => {
    const { edit, target } = editWith();
    target.create.mockResolvedValueOnce(null);
    edit.point({ x: 400, y: 100 });
    expect(await edit.apply()).toBeNull();
    expect(edit.status).toBe('refused');
    edit.point({ x: 300, y: 100 });
    expect(target.check).toHaveBeenLastCalledWith({ x: 100, y: 100 }, { x: 300, y: 100 }, null);
    expect(edit.status).toBe('ready');
  });
});
