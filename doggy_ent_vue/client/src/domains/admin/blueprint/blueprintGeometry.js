const depth = { vue: 15, state: 2, server: -12, provider: -22, database: -22 }
const point = (x, y, z = 0) => ({ x, y, z })
const interpolate = (a, b, t) => point(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t)

export function getBlueprintLayout(map, width) {
  const compact = width < 680
  const key = compact ? 'compact' : 'desktop'
  const slots = Object.values(map.nodes).map(node => node[key])
  const columns = 1 + Math.max(...slots.map(([col]) => col))
  const rows = 1 + Math.max(...slots.map(([, row]) => row))
  const spacing = compact ? 104 : 101
  const height = 139 + (rows - 1) * spacing
  const cell = width / columns
  const nodeWidth = Math.max(64, Math.min(208, cell - (compact ? 40 : 58)))
  const positions = Object.fromEntries(Object.entries(map.nodes).map(([id, node]) => {
    const [col, row] = node[key]
    return [id, point((col + .5) * cell - width / 2, height / 2 - 72 - row * spacing, depth[node.kind])]
  }))
  const paths = Object.fromEntries(Object.entries(map.edges).map(([id, edge]) =>
    [id, getEdgePath(edge, positions[edge.from], positions[edge.to], nodeWidth, compact)]))
  return { compact, width, height, nodeWidth, positions, paths }
}

function getEdgePath(edge, a, b, width, compact) {
  const dx = b.x - a.x, dy = b.y - a.y
  const sx = Math.sign(dx), sy = Math.sign(dy), hw = width / 2 + 3, hh = 34
  const { bend } = edge
  if (!dy) {
    if (bend === 'low' || bend === 'high') {
      const sign = bend === 'low' ? -1 : 1
      const rail = a.y + (hh + 6) * sign
      return [point(a.x, a.y + hh * sign, a.z), point(a.x, rail), point(b.x, rail), point(b.x, b.y + hh * sign, b.z)]
    }
    const offset = bend === 'parallel' ? 16 : 0
    return [point(a.x + sx * hw, a.y + offset, a.z), point(b.x - sx * hw, b.y + offset, b.z)]
  }
  if (!dx) {
    const offset = bend === 'parallel' ? 19 : 0
    return [point(a.x + offset, a.y + sy * hh, a.z), point(b.x + offset, b.y - sy * hh, b.z)]
  }
  if (bend === 'gutter' || bend === 'parallel'
    || (compact && bend === 'between' && Math.abs(dy) > 150 && edge.kind === 'return')) {
    const rail = (a.x + b.x) / 2 + (bend === 'parallel' ? sx * 14 : 0)
    return [point(a.x + sx * hw, a.y, a.z), point(rail, a.y), point(rail, b.y), point(b.x - sx * hw, b.y, b.z)]
  }
  const elbow = Math.abs(dy) > 150 && bend === 'between'
    ? b.y - sy * 49 : (a.y + b.y) / 2 + (bend === 'high' ? 8 : bend === 'low' ? -8 : 0)
  return [point(a.x, a.y + sy * hh, a.z), point(a.x, elbow), point(b.x, elbow), point(b.x, b.y - sy * hh, b.z)]
}

export function viewAngles(layout, { pitch, yaw }) {
  return layout.compact ? [pitch * .68, yaw * .37] : [pitch, yaw]
}

export function projectBlueprintPoint(p, layout, [pitch, yaw]) {
  const y = p.y * Math.cos(pitch) - p.z * Math.sin(pitch)
  const z = p.y * Math.sin(pitch) + p.z * Math.cos(pitch)
  return [p.x * Math.cos(yaw) + z * Math.sin(yaw) + layout.width / 2, layout.height / 2 - y]
}

export function pointOnBlueprintPath(path, progress) {
  if (progress <= 0) return path[0]
  if (progress >= 1) return path.at(-1)
  const lengths = path.slice(1).map((p, i) => Math.hypot(p.x - path[i].x, p.y - path[i].y, p.z - path[i].z))
  let remaining = lengths.reduce((total, length) => total + length, 0) * progress
  for (const [i, length] of lengths.entries()) {
    if (length && remaining <= length) return interpolate(path[i], path[i + 1], remaining / length)
    remaining -= length
  }
  return path.at(-1)
}
