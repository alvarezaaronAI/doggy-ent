import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import Ajv2020 from 'ajv/dist/2020.js'
import { describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import map from '../../../src/domains/admin/blueprint/data/storefront-to-order.json'
import schema from '../../../src/domains/admin/blueprint/data/blueprint.schema.json'
import { getBlueprintLayout, pointOnBlueprintPath, projectBlueprintPoint, viewAngles } from '../../../src/domains/admin/blueprint/blueprintGeometry.js'
import { useBlueprintIncidents } from '../../../src/domains/admin/blueprint/useBlueprintIncidents.js'

describe('versioned system blueprint', () => {
  it('validates node and scenario fields against JSON Schema 2020-12', () => {
    const validate = new Ajv2020({ allErrors: true }).compile(schema)
    expect(validate(map), JSON.stringify(validate.errors)).toBe(true)
    const invalid = structuredClone(map)
    invalid.nodes.action.file = 'client/src/action.js'
    expect(validate(invalid)).toBe(false)
  })

  it('ties named Vue files and service boundaries to real files and valid graph references', () => {
    const nodes = Object.entries(map.nodes)
    expect(new Set(map.scenarios.map(scenario => scenario.id)).size).toBe(map.scenarios.length)
    for (const [, node] of nodes) {
      for (const file of [node.file, ...node.related]) expect(existsSync(resolve(process.cwd(), '..', file)), file).toBe(true)
    }
    for (const mode of ['desktop', 'compact']) {
      expect(new Set(nodes.map(([, node]) => node[mode].join(','))).size).toBe(nodes.length)
    }
    for (const edge of Object.values(map.edges)) {
      expect(Object.hasOwn(map.nodes, edge.from)).toBe(true)
      expect(Object.hasOwn(map.nodes, edge.to)).toBe(true)
      expect(edge.from).not.toBe(edge.to)
    }
    for (const scenario of map.scenarios) {
      for (const step of scenario.steps) for (const id of step.edges) expect(Object.hasOwn(map.edges, id)).toBe(true)
      if (scenario.failure) {
        expect(scenario.steps.at(-1).edges.some(id =>
          [map.edges[id].from, map.edges[id].to].includes(scenario.failure))).toBe(true)
      }
    }
  })

  it('separates Add to bag from API traffic and assigns failure to the correct stop', () => {
    const bag = map.scenarios.find(item => item.id === 'bag').steps.flatMap(s => s.edges)
    expect(bag.some(id => ['server', 'provider'].includes(map.nodes[map.edges[id].to].kind))).toBe(false)
    const purchase = map.scenarios.find(item => item.id === 'purchase').steps.flatMap(s => s.edges)
    expect(purchase.indexOf('verified')).toBeLessThan(purchase.indexOf('finalize'))
    expect(purchase.at(-1)).toBe('receipt-data')
    expect(map.scenarios.find(item => item.id === 'order-pending').steps.at(-1).edges).toEqual(['finalize'])
  })

  it.each([280, 360, 679, 900, 1380])('keeps nodes in bounds when orbited at width %s', width => {
    const layout = getBlueprintLayout(map, width)
    const angles = viewAngles(layout, { yaw: .32, pitch: .27 })
    for (const p of Object.values(layout.positions)) {
      const [x, y] = projectBlueprintPoint(p, layout, angles)
      expect(x - layout.nodeWidth / 2).toBeGreaterThan(0)
      expect(x + layout.nodeWidth / 2).toBeLessThan(width)
      expect(y).toBeGreaterThan(30)
      expect(y).toBeLessThan(layout.height - 30)
    }
    for (const path of Object.values(layout.paths)) {
      expect(pointOnBlueprintPath(path, 0)).toEqual(path[0])
      expect(pointOnBlueprintPath(path, 1)).toEqual(path.at(-1))
    }
  })
})

describe('observed blueprint incidents', () => {
  it('never reads issue history from an unverified or Railway target', async () => {
    const scope = effectScope()
    const fetchIssues = vi.fn()
    const incidents = scope.run(() => useBlueprintIncidents(map, {
      check: async () => ({ development: { target: { code: 'RAILWAY_DB' }, databaseConnected: true } }),
      fetchIssues,
    }))
    await incidents.refresh()
    expect(fetchIssues).not.toHaveBeenCalled()
    expect(incidents.error.value).toMatch(/unavailable/)
    scope.stop()
  })

  it('clears the open highlight on resolution without losing the case history', async () => {
    const scope = effectScope()
    const issue = { source: 'blueprint:quote', caseNumber: 'INT-FIXTURE', status: 'NEW', occurrenceCount: 2 }
    const update = vi.fn(async () => ({ ...issue, status: 'RESOLVED' }))
    const incidents = scope.run(() => useBlueprintIncidents(map, {
      check: async () => ({ development: { target: { code: 'LOCAL' }, databaseConnected: true } }),
      fetchIssues: async () => ({ issues: [issue] }), update,
    }))
    await incidents.refresh()
    expect(incidents.status.value.api).toBe('open')
    await incidents.resolve(issue.caseNumber)
    expect(update).toHaveBeenCalledWith(issue.caseNumber, { status: 'RESOLVED' })
    expect(incidents.status.value.api).toBe('not-observed')
    expect(incidents.byNode.value.api[0].occurrenceCount).toBe(2)
    scope.stop()
  })
})
