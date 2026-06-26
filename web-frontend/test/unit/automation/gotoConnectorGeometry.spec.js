import {
  assignLanes,
  buildGotoPath,
  arrowPoints,
  gutterXForLane,
  GOTO_GUTTER_BASE,
  GOTO_LANE_GAP,
} from '@baserow/modules/automation/utils/gotoConnectorGeometry'

describe('assignLanes', () => {
  test('nested jumps get concentric lanes, innermost closest', () => {
    const lanes = assignLanes([
      { id: 'outer', top: 0, bottom: 100 },
      { id: 'middle', top: 20, bottom: 80 },
      { id: 'inner', top: 40, bottom: 60 },
    ])
    expect(lanes.get('inner')).toBe(0)
    expect(lanes.get('middle')).toBe(1)
    expect(lanes.get('outer')).toBe(2)
  })

  test('disjoint jumps reuse the innermost lane', () => {
    const lanes = assignLanes([
      { id: 'a', top: 0, bottom: 10 },
      { id: 'b', top: 20, bottom: 30 },
    ])
    expect(lanes.get('a')).toBe(0)
    expect(lanes.get('b')).toBe(0)
  })

  test('crossing (partially overlapping) jumps get distinct lanes', () => {
    const lanes = assignLanes([
      { id: 'p', top: 0, bottom: 50 },
      { id: 'q', top: 30, bottom: 80 },
    ])
    expect(lanes.get('p')).not.toBe(lanes.get('q'))
  })

  test('touching endpoints are not treated as an overlap', () => {
    const lanes = assignLanes([
      { id: 'a', top: 0, bottom: 50 },
      { id: 'b', top: 50, bottom: 100 },
    ])
    expect(lanes.get('a')).toBe(0)
    expect(lanes.get('b')).toBe(0)
  })

  test('does not mutate the input array', () => {
    const intervals = [
      { id: 'a', top: 40, bottom: 60 },
      { id: 'b', top: 0, bottom: 100 },
    ]
    const snapshot = [...intervals]
    assignLanes(intervals)
    expect(intervals).toEqual(snapshot)
  })
})

describe('buildGotoPath', () => {
  test('starts at the source anchor and ends at the destination anchor', () => {
    const { d, arrow } = buildGotoPath({
      sourceX: 100,
      sourceY: 10,
      destX: 100,
      destY: 210,
      gutterX: 40,
    })
    expect(d.startsWith('M 100,10')).toBe(true)
    expect(d.trimEnd().endsWith('L 100,210')).toBe(true)
    expect(arrow).toEqual({ x: 100, y: 210 })
  })

  test('routes a downward jump through the gutter', () => {
    const { d } = buildGotoPath({
      sourceX: 100,
      sourceY: 10,
      destX: 100,
      destY: 210,
      gutterX: 40,
    })
    // Vertical run sits on the gutter x.
    expect(d).toContain('L 40,')
  })

  test('self-target produces a loop ending below the anchor', () => {
    const { d, arrow } = buildGotoPath({
      sourceX: 100,
      sourceY: 50,
      destX: 100,
      destY: 50,
      gutterX: 40,
    })
    expect(d.startsWith('M 100,50')).toBe(true)
    expect(arrow.x).toBe(100)
    expect(arrow.y).toBeGreaterThan(50)
  })
})

describe('arrowPoints', () => {
  test('tip sits at the destination with the base to its left', () => {
    const points = arrowPoints(100, 50, 6).split(' ')
    expect(points[0]).toBe('100,50')
    expect(points).toHaveLength(3)
    // Both base vertices are left of the tip.
    expect(parseFloat(points[1].split(',')[0])).toBeLessThan(100)
    expect(parseFloat(points[2].split(',')[0])).toBeLessThan(100)
  })
})

describe('gutterXForLane', () => {
  test('each lane steps further left from the column', () => {
    expect(gutterXForLane(200, 0)).toBe(200 - GOTO_GUTTER_BASE)
    expect(gutterXForLane(200, 1)).toBe(200 - GOTO_GUTTER_BASE - GOTO_LANE_GAP)
    expect(gutterXForLane(200, 2)).toBe(
      200 - GOTO_GUTTER_BASE - 2 * GOTO_LANE_GAP
    )
  })
})
