// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PlanFieldTag } from '../src/building-plan/plan-field-tag.jsx';

// Its styles need the build's vanilla-extract step: class names stand in for them here.
vi.mock('../src/building-plan/plan-field-tag.css.js', () => ({
  root: 'root',
  shared: 'shared',
  note: 'note',
  noteTitle: 'note-title',
  noteBody: 'note-body',
}));

// A shared wall shown as shared (2026-11-23, decided with a mockup): its whole-wall field's tag is
// a button opening a note that names the rooms sharing it. The tag's words and the note are
// core's (`presentation.fieldTag`, `fieldNote`, G35, 2026-12-15); the tag is plain text (style C).

describe('the tag on screen', () => {
  afterEach(cleanup);
  const note = { title: 'Shared with Kitchen', body: 'A value set here applies to Kitchen too.' };

  it('is plain text without a note', () => {
    render(<PlanFieldTag text="Whole wall" className="tag" />);
    expect(screen.getByText('Whole wall').tagName).toBe('SPAN');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('opens its note on a click; Esc and a click elsewhere close it', () => {
    render(
      <div>
        <PlanFieldTag text="Shared wall" note={note} className="tag" />
        <p>Elsewhere</p>
      </div>
    );
    const tag = screen.getByRole('button', { name: 'Shared wall: Shared with Kitchen' });
    expect(tag.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(tag);
    expect(tag.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('status').textContent).toBe(note.title + note.body);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(tag.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(tag);
    fireEvent.pointerDown(screen.getByText('Elsewhere'));
    expect(tag.getAttribute('aria-expanded')).toBe('false');
  });
});
