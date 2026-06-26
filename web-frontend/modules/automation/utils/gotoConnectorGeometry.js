/**
 * Pure geometry helpers for the "Go to node" dotted connectors drawn in the
 * workflow editor. Kept free of any DOM/Vue dependency so the lane-assignment
 * and path-building logic can be unit tested in isolation.
 */

// Distance (in unscaled canvas px) between the column's left edge and the
// first lane, plus the gap added for every additional lane.
export const GOTO_GUTTER_BASE = 24
export const GOTO_LANE_GAP = 16
export const GOTO_CORNER_RADIUS = 8
export const GOTO_ARROW_SIZE = 6

/**
 * Assigns a horizontal "lane" to every jump so that connectors whose vertical
 * spans overlap never end up drawn on top of each other.
 *
 * Each jump is described by the vertical interval it covers (`top`/`bottom`).
 * Intervals are processed shortest-span-first and greedily placed in the
 * lowest lane (closest to the node column) that has no overlapping occupant.
 * Because a shorter jump claims an inner lane before the longer jump that
 * contains it, nested jumps form clean concentric brackets, while unrelated
 * (non-overlapping) jumps happily reuse the innermost lane.
 *
 * @param {Array<{id: number|string, top: number, bottom: number}>} intervals
 * @returns {Map<number|string, number>} jump id -> lane index (0 = innermost)
 */
export function assignLanes(intervals) {
  const ordered = [...intervals].sort((a, b) => {
    const spanA = a.bottom - a.top
    const spanB = b.bottom - b.top
    if (spanA !== spanB) {
      return spanA - spanB
    }
    return a.top - b.top
  })

  const lanes = []
  const result = new Map()

  for (const interval of ordered) {
    let lane = 0
    // Find the lowest lane with no occupant whose span overlaps this one.
    // Touching endpoints (equal coordinates) are not treated as an overlap.
    while (
      (lanes[lane] || []).some(
        (other) => interval.top < other.bottom && other.top < interval.bottom
      )
    ) {
      lane += 1
    }
    if (!lanes[lane]) {
      lanes[lane] = []
    }
    lanes[lane].push(interval)
    result.set(interval.id, lane)
  }

  return result
}

/**
 * Builds the SVG path for a single jump, routed through a left-hand gutter:
 * the line leaves the source node's left edge, runs vertically in the gutter,
 * then re-enters the destination node's left edge. Corners are rounded with a
 * quadratic curve, mirroring the idiom used by `WorkflowConnector`.
 *
 * A jump that targets its own node (source and destination coincide) is drawn
 * as a small loop in the gutter.
 *
 * @returns {{d: string, arrow: {x: number, y: number}}} path data plus the
 *   destination anchor where the arrow head should point.
 */
export function buildGotoPath({
  sourceX,
  sourceY,
  destX,
  destY,
  gutterX,
  radius = GOTO_CORNER_RADIUS,
}) {
  // Self-target: draw a small loop leaving and re-entering the same edge.
  if (Math.abs(destX - sourceX) < 1 && Math.abs(destY - sourceY) < 1) {
    const loop = 18
    const top = sourceY - loop
    const bottom = sourceY + loop
    const d = [
      `M ${sourceX},${sourceY}`,
      `L ${gutterX + radius},${top}`,
      `Q ${gutterX},${top} ${gutterX},${top + radius}`,
      `L ${gutterX},${bottom - radius}`,
      `Q ${gutterX},${bottom} ${gutterX + radius},${bottom}`,
      `L ${destX},${bottom}`,
    ].join(' ')
    return { d, arrow: { x: destX, y: bottom } }
  }

  const v = destY > sourceY ? 1 : -1
  const d = [
    `M ${sourceX},${sourceY}`,
    `L ${gutterX + radius},${sourceY}`,
    `Q ${gutterX},${sourceY} ${gutterX},${sourceY + v * radius}`,
    `L ${gutterX},${destY - v * radius}`,
    `Q ${gutterX},${destY} ${gutterX + radius},${destY}`,
    `L ${destX},${destY}`,
  ].join(' ')
  return { d, arrow: { x: destX, y: destY } }
}

/**
 * Returns the `points` attribute for a right-pointing arrow head whose tip
 * sits at (x, y) — i.e. entering a node from the gutter on its left.
 */
export function arrowPoints(x, y, size = GOTO_ARROW_SIZE) {
  const half = size / 1.4
  return `${x},${y} ${x - size},${y - half} ${x - size},${y + half}`
}

/**
 * Horizontal position of a jump's gutter lane, given the left edge of the
 * column the jump lives in and the lane it was assigned.
 */
export function gutterXForLane(columnLeft, lane) {
  return columnLeft - GOTO_GUTTER_BASE - lane * GOTO_LANE_GAP
}
