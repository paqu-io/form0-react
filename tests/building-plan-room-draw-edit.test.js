import { describe, expect, it, vi } from 'vitest';
import { RoomDrawEdit } from 'form0-core/building-plan/canvas/internals';

// Step 4, 4g-1 (T14, TD2 to TD6; 2026-12-01): a room drawn by typing, nothing of the DOM (a
// laser meter could type its width too). Its first corner at (100, 100), canvas units at 100 a
// metre: the width is typed, then (Tab) the depth; a typed one is held, the other follows the
// pointer, which also says which way the room grows. While a value is held, core's verdict on
// the room it would create; Enter draws what is shown.

const editWith = (checks = () => ({ status: 'ready' }), created = { id: 'r' }) => {
  const controller = {
    checkCreateRoom: vi.fn((rect) => checks(rect)),
    createRoom: vi.fn(async () => created),
    clearPreview: vi.fn(),
  };
  const edit = new RoomDrawEdit({
    controller,
    gridSize: 100,
    corner: { x: 100, y: 100 },
    pointer: { x: 100, y: 100 },
  });
  return { edit, controller };
};

describe('a room drawn by typing (4g-1)', () => {
  it('opens on the width, following the pointer until typed; nothing asked of core', () => {
    const { edit, controller } = editWith();
    expect(edit.key).toBe('draw:room:width');
    expect(edit.text).toBe('0.00');
    expect(edit.live).toBe(true);
    edit.point({ x: 420, y: 350 });
    expect(edit.text).toBe('3.20');
    expect(edit.rect).toEqual({ x: 100, y: 100, width: 320, height: 250 });
    expect(controller.checkCreateRoom).not.toHaveBeenCalled();
  });

  it('a typed width is held, the pointer giving its direction; the depth follows, then is typed', () => {
    const { edit, controller } = editWith();
    edit.point({ x: 20, y: 300 });
    edit.type('4');
    expect(edit.live).toBe(false);
    // Left of the corner: the room grows left; its depth from the pointer.
    expect(edit.rect).toEqual({ x: -300, y: 100, width: 400, height: 200 });
    expect(controller.checkCreateRoom).toHaveBeenLastCalledWith(edit.rect);
    edit.point({ x: 900, y: 40 });
    expect(edit.rect).toEqual({ x: 100, y: 40, width: 400, height: 60 });
    expect(edit.text).toBe('4');
    edit.swap();
    expect(edit.key).toBe('draw:room:depth');
    expect(edit.text).toBe('0.60');
    expect(edit.live).toBe(true);
    edit.type('2.5');
    expect(edit.rect).toEqual({ x: 100, y: -150, width: 400, height: 250 });
    edit.swap();
    expect(edit.text).toBe('4.00');
    expect(edit.live).toBe(false);
  });

  it('typing stops the field following the pointer at once, before it is read', () => {
    const { edit } = editWith();
    edit.edit('3');
    edit.point({ x: 500, y: 300 });
    expect(edit.text).toBe('3');
    expect(edit.live).toBe(false);
  });

  it('Enter draws what is shown; with no depth to draw yet, it moves to the depth', async () => {
    const { edit, controller } = editWith();
    edit.type('4');
    expect(edit.missing).toBe('depth');
    expect(controller.checkCreateRoom).not.toHaveBeenCalled();
    edit.swap();
    edit.type('3');
    expect(edit.missing).toBeNull();
    expect(await edit.apply()).toEqual({ id: 'r' });
    expect(controller.createRoom).toHaveBeenCalledWith({ x: 100, y: 100, width: 400, height: 300 });
  });

  it('a refused draw is the room as it was: the pointer moving it, core is asked again', async () => {
    const { edit, controller } = editWith((rect) =>
      rect.x < 100
        ? { status: 'conflict', issues: [{ code: 'overlapping_rooms' }] }
        : { status: 'ready' }
    );
    controller.createRoom.mockResolvedValueOnce(null);
    edit.point({ x: 20, y: 300 });
    expect(await edit.apply()).toBeNull();
    expect(edit.status).toBe('refused');
    controller.checkCreateRoom.mockClear();
    edit.point({ x: 400, y: 300 });
    expect(controller.checkCreateRoom).toHaveBeenCalledWith({
      x: 100,
      y: 100,
      width: 300,
      height: 200,
    });
    expect(edit.status).toBe('ready');
    // Ready again, nothing typed: the pointer alone asks core nothing (TD6).
    controller.checkCreateRoom.mockClear();
    edit.point({ x: 500, y: 300 });
    expect(controller.checkCreateRoom).not.toHaveBeenCalled();
    expect(await edit.apply()).toEqual({ id: 'r' });
  });

  it('refused by core: stays open, nothing drawn; not a length: says so', async () => {
    const { edit, controller } = editWith((rect) =>
      rect.width > 300
        ? { status: 'conflict', issues: [{ code: 'overlapping_rooms' }] }
        : { status: 'ready' }
    );
    edit.point({ x: 300, y: 300 });
    edit.type('5');
    expect(edit.status).toBe('refused');
    expect(await edit.apply()).toBeNull();
    expect(controller.createRoom).not.toHaveBeenCalled();
    edit.type('abc');
    expect(edit.status).toBe('invalid');
    expect(edit.example).toBe('4.20');
    // Tab keeps the field on what isn't a length.
    expect(edit.swap()).toBe(false);
    expect(edit.key).toBe('draw:room:width');
  });
});
