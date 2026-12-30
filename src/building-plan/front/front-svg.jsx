import React from 'react';
import { planText } from 'form0-core/building-plan/canvas';
import { FrontChains } from './front-chains-svg.jsx';
import * as styles from './front-view.css.js';

/**
 * The front view's drawing (A2), from its laid out shapes and lengths (core's `front-shapes.js` and
 * `front-chains.js`), in px. Parts that open by double-click carry `data-part` (their index in
 * `openable`); the view finds the part from it.
 */

const MARKER_RADIUS = 9.5;

function Piece({ piece, part }) {
  const { x, y, w, h } = piece;
  // The side's other wall picks by a click.
  const pickable = piece.shown ? '' : ` ${styles.openable}`;
  if (!piece.unknown)
    return (
      <rect
        className={`${styles.wallFace}${pickable}`}
        x={x}
        y={y}
        width={w}
        height={h}
        {...part}
      />
    );
  // Its height unknown: three sides drawn, the top dashed.
  return (
    <g className={pickable || undefined} {...part}>
      <rect className={styles.wallFace} x={x} y={y} width={w} height={h} stroke="none" />
      <path className={styles.wallEdge} d={`M${x} ${y} V${y + h} H${x + w} V${y}`} />
      <line className={styles.unknownTop} x1={x} y1={y} x2={x + w} y2={y} />
    </g>
  );
}

/** A part's box, or what is left of it where doors and windows cut it (`outline`, a sill band). */
function Body({ shape, ...props }) {
  if (shape.outline != null) return <path d={shape.outline} {...props} />;
  return <rect x={shape.x} y={shape.y} width={shape.w} height={shape.h} {...props} />;
}

/**
 * A part: its box, a diagonal cross (a room beam seen end on), its name. An element's entry's own
 * (A4) in the accent, not pointing (the entry's own, as on the plan); the rest at half strength.
 */
function Element({ shape, className, labelClass, part, cross = false }) {
  const { x, y, w, h } = shape;
  const strength = shape.faded ? styles.faded : shape.dimmed ? styles.dimmed : undefined;
  return (
    <g
      className={strength}
      data-name={shape.name}
      data-selected={shape.selected || undefined}
      data-subject={shape.subject || undefined}
    >
      <Body
        shape={shape}
        className={shape.subject ? className : `${className} ${styles.openable}`}
        {...part}
      />
      {cross && (
        <path
          className={styles.cross}
          d={`M${x} ${y} L${x + w} ${y + h} M${x + w} ${y} L${x} ${y + h}`}
        />
      )}
      {shape.unknown && <line className={styles.unknownTop} x1={x} y1={y} x2={x + w} y2={y} />}
      {/* A door's or window's elevation mark: solid toward the viewer, dashed away; a double
          casement's centre line, where its sashes meet, always solid. */}
      {shape.swing?.centre && <path className={styles.swingMark} d={shape.swing.centre} />}
      {shape.swing?.d && (
        <path
          className={
            shape.swing.away ? `${styles.swingMark} ${styles.swingMarkAway}` : styles.swingMark
          }
          d={shape.swing.d}
          data-door-swing={shape.swing.away ? 'away' : 'toward'}
        />
      )}
      {(shape.selected || shape.subject) && <Body shape={shape} className={styles.selected} />}
      {shape.label && (
        <text
          className={shape.subject ? `${labelClass} ${styles.subjectName}` : labelClass}
          x={shape.label.x}
          y={shape.label.y}
          textAnchor={shape.label.anchor}
        >
          {shape.name}
        </text>
      )}
    </g>
  );
}

/**
 * @param {{ shapes: object, chains: object, openable: object[] }} props `openable`: the parts
 *   that open, in the order their `data-part` counts
 */
export function FrontSvg({ shapes, chains, openable }) {
  const part = (shape) => {
    const index = openable.indexOf(shape);
    return index >= 0 ? { 'data-part': index } : {};
  };
  const { pieces, beams, openings, columns, roomBeams, freeWalls, problems, folds } = shapes;
  const { floor, unknown, missing, markers } = shapes;
  // In draw order; an element's entry's own (A4) last, over the rest, under the clash areas.
  const elements = [
    ...beams.map((shape) => [shape, styles.beam, styles.name]),
    ...columns.map((shape) => [shape, styles.column, styles.name]),
    ...(freeWalls || []).map((shape) => [shape, styles.freeWall, styles.name]),
    ...roomBeams.map((shape) => [shape, styles.beam, styles.name, shape.endOn]),
    ...openings.map((shape) => [shape, styles.opening, styles.openingName]),
  ];
  const ordered = [
    ...elements.filter(([shape]) => !shape.subject),
    ...elements.filter(([shape]) => shape.subject),
  ];
  return (
    <>
      <g className={styles.faded}>
        {pieces
          .filter((piece) => !piece.shown)
          .map((piece) => (
            <Piece key={piece.key} piece={piece} part={part(piece)} />
          ))}
      </g>
      {pieces
        .filter((piece) => piece.shown)
        .map((piece) => (
          <Piece key={piece.key} piece={piece} part={part(piece)} />
        ))}
      {pieces
        .filter((piece) => piece.selected)
        .map((piece) => (
          <rect
            key={`selected:${piece.key}`}
            className={styles.selected}
            x={piece.x}
            y={piece.y}
            width={piece.w}
            height={piece.h}
            data-selected-wall={piece.label}
          />
        ))}
      {ordered.map(([shape, className, labelClass, cross]) => (
        <Element
          key={shape.key}
          shape={shape}
          className={className}
          labelClass={labelClass}
          part={part(shape)}
          cross={Boolean(cross)}
        />
      ))}
      {problems.map((problem) => (
        <rect
          key={problem.key}
          className={problem.dimmed ? `${styles.problem} ${styles.dimmed}` : styles.problem}
          x={problem.x}
          y={problem.y}
          width={problem.w}
          height={problem.h}
        />
      ))}
      {folds.map((fold) => (
        <line
          key={fold.key}
          className={styles.fold}
          x1={fold.x}
          y1={fold.y0}
          x2={fold.x}
          y2={fold.y1}
        />
      ))}
      <line className={styles.floorLine} x1={floor.x0} y1={floor.y} x2={floor.x1} y2={floor.y} />
      {unknown && (
        <text className={styles.note} x={unknown.x} y={unknown.y}>
          {planText('plan.front.heightUnknown')}
        </text>
      )}
      {missing && (
        <text className={styles.note} x={missing.x} y={missing.y}>
          {planText('plan.front.notDrawn', { name: missing.name })}
        </text>
      )}
      <FrontChains chains={chains} />
      {markers.map((marker) => (
        <g key={marker.key} aria-hidden="true">
          <circle className={styles.marker} cx={marker.x} cy={marker.y} r={MARKER_RADIUS} />
          <text className={styles.markerText} x={marker.x} y={marker.y + 4.5} textAnchor="middle">
            !
          </text>
        </g>
      ))}
    </>
  );
}
