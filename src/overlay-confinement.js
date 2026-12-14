// An entry dialog held inside its host's box (2026-12-14, the web template's modal and drawer).
// Entry dialogs open fixed over the whole screen, from inside the form's root. An ancestor with a
// transform, translate, scale, rotate, perspective, filter or backdrop filter, a will-change
// naming one of them, or layout or paint containment becomes the containing block of fixed
// descendants: the entry is confined to that box and scrolls along with it. Hosts differ, so
// form0-react only says so, once per page, in the console; the host decides what to change.

const STYLE_PROPERTIES = [
  ['transform', 'transform'],
  ['translate', 'translate'],
  ['scale', 'scale'],
  ['rotate', 'rotate'],
  ['perspective', 'perspective'],
  ['filter', 'filter'],
  ['backdropFilter', 'backdrop-filter'],
];
const WILL_CHANGE = /\b(transform|translate|scale|rotate|perspective|filter|backdrop-filter)\b/;
const CONTAIN = /\b(layout|paint|strict|content)\b/;
const isSet = (value) => value != null && value !== '' && value !== 'none';

/**
 * Why an element is the containing block of its fixed descendants, as a CSS declaration.
 * @param {CSSStyleDeclaration | Record<string, string>} style the element's computed style
 * @returns {string | null}
 */
export function fixedContainmentReason(style) {
  for (const [property, name] of STYLE_PROPERTIES)
    if (isSet(style[property])) return `${name}: ${style[property]}`;
  if (WILL_CHANGE.test(style.willChange || '')) return `will-change: ${style.willChange}`;
  if (CONTAIN.test(style.contain || '')) return `contain: ${style.contain}`;
  return null;
}

const describe = (element) => {
  const className = typeof element.className === 'string' ? element.className.trim() : '';
  const shown = className.length > 60 ? `${className.slice(0, 60)}…` : className;
  return `<${element.tagName.toLowerCase()}${shown ? ` class="${shown}"` : ''}>`;
};

/**
 * The console message for an entry overlay that an ancestor confines, or null when none does.
 * @param {Element} overlay the entry dialog's full-screen overlay
 * @param {(element: Element) => CSSStyleDeclaration} [styleOf]
 * @returns {string | null}
 */
export function overlayConfinementMessage(
  overlay,
  styleOf = (element) => element.ownerDocument.defaultView.getComputedStyle(element)
) {
  const root = overlay?.ownerDocument?.documentElement;
  for (let element = overlay?.parentElement; element && element !== root; ) {
    const reason = fixedContainmentReason(styleOf(element));
    if (reason)
      return (
        `form0-react: an entry dialog opened inside ${describe(element)}, whose ${reason} ` +
        "holds full-screen overlays to that element's box: the dialog is confined to it and " +
        'scrolls along with it. Render the form in a container without a transform, translate, ' +
        'will-change: transform, filter or containment (see Placement in the form0 React docs).'
      );
    element = element.parentElement;
  }
  return null;
}

let warned = false;

/**
 * Ref callback for an entry dialog's overlay: warns once per page when a host box confines it.
 * @param {Element | null} overlay
 */
export function warnIfOverlayConfined(overlay) {
  if (warned || !overlay || typeof window === 'undefined') return;
  const message = overlayConfinementMessage(overlay);
  if (!message) return;
  warned = true;
  console.warn(message);
}
