// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { fixedContainmentReason, overlayConfinementMessage } from '../src/overlay-confinement.js';

// The web template's modal (2026-12-14): its dialog box, centred with translate, held the form's
// entry dialogs inside itself, and they scrolled along with it. form0-react says so in the console.

const none = {
  transform: 'none',
  translate: 'none',
  scale: 'none',
  rotate: 'none',
  perspective: 'none',
  filter: 'none',
  backdropFilter: 'none',
  willChange: 'auto',
  contain: 'none',
};

/** overlay inside form root inside host inside body, each with its own computed style. */
function tree(hostStyle) {
  const host = document.createElement('div');
  host.className = 'host-dialog fixed';
  const root = document.createElement('div');
  const overlay = document.createElement('div');
  root.appendChild(overlay);
  host.appendChild(root);
  document.body.appendChild(host);
  const styles = new Map([[host, { ...none, ...hostStyle }]]);
  return { overlay, host, styleOf: (element) => styles.get(element) || none };
}

describe('an entry overlay held by its host', () => {
  it('names the host and the declaration that holds it', () => {
    const { overlay, styleOf } = tree({ translate: '-50% -50%' });
    const message = overlayConfinementMessage(overlay, styleOf);
    expect(message).toContain('<div class="host-dialog fixed">');
    expect(message).toContain('translate: -50% -50%');
  });

  it('finds the drawer case: will-change naming transform', () => {
    expect(fixedContainmentReason({ ...none, willChange: 'transform' })).toBe(
      'will-change: transform'
    );
    expect(fixedContainmentReason({ ...none, willChange: 'opacity' })).toBeNull();
  });

  it('finds transforms, filters and layout or paint containment', () => {
    expect(fixedContainmentReason({ ...none, transform: 'matrix(1, 0, 0, 1, 0, 0)' })).toMatch(
      /^transform/
    );
    expect(fixedContainmentReason({ ...none, filter: 'blur(2px)' })).toMatch(/^filter/);
    expect(fixedContainmentReason({ ...none, contain: 'paint' })).toBe('contain: paint');
    expect(fixedContainmentReason({ ...none, contain: 'style' })).toBeNull();
  });

  it('says nothing when no ancestor holds it', () => {
    const { overlay, styleOf } = tree({});
    expect(overlayConfinementMessage(overlay, styleOf)).toBeNull();
  });
});
