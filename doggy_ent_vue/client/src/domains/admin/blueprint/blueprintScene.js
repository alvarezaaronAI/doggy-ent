import {
  ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial,
  OrthographicCamera, Scene, SphereGeometry, Vector3, WebGLRenderer,
} from 'three'
import { pointOnBlueprintPath } from './blueprintGeometry'

export function createBlueprintScene(canvas) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  const scene = new Scene()
  const world = new Group()
  scene.add(world)
  const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 2000)
  camera.position.z = 700
  const up = new Vector3(0, 1, 0)
  let wires = {}
  let layout
  const material = () => new MeshBasicMaterial({ transparent: true, depthWrite: false })

  function clear() {
    for (const obj of [...world.children]) {
      obj.geometry.dispose()
      obj.material.dispose()
      world.remove(obj)
    }
  }

  function setLayout(next, edges) {
    layout = next
    clear()
    renderer.setSize(next.width, next.height, false)
    camera.left = -next.width / 2
    camera.right = next.width / 2
    camera.top = next.height / 2
    camera.bottom = -next.height / 2
    camera.updateProjectionMatrix()
    wires = {}
    for (const [id, path] of Object.entries(next.paths)) {
      const vertices = path.map(({ x, y, z }) => new Vector3(x, y, z))
      const parts = []
      const segment = (start, end) => {
        const delta = new Vector3().subVectors(end, start)
        const length = delta.length()
        if (length < .1) return
        const mesh = new Mesh(new CylinderGeometry(1, 1, length, 7), material())
        mesh.quaternion.setFromUnitVectors(up, delta.normalize())
        mesh.position.copy(start).lerp(end, .5)
        parts.push(mesh)
      }
      for (let i = 1; i < vertices.length; i++) {
        const [a, b] = [vertices[i - 1], vertices[i]]
        const length = a.distanceTo(b)
        if (edges[id].kind !== 'return') segment(a, b)
        else for (let d = 0; d < length; d += 10) {
          segment(a.clone().lerp(b, d / length), a.clone().lerp(b, Math.min(d + 5, length) / length))
        }
      }
      const tip = vertices.at(-1)
      const dir = new Vector3().subVectors(tip, vertices.at(-2)).normalize()
      const arrow = new Mesh(new ConeGeometry(4.8, 12, 10), material())
      arrow.quaternion.setFromUnitVectors(up, dir)
      arrow.position.copy(tip).addScaledVector(dir, -6)
      parts.push(arrow)
      const pulse = new Mesh(new SphereGeometry(5.5, 14, 10), material())
      pulse.renderOrder = 3
      world.add(...parts, pulse)
      wires[id] = { parts, pulse }
    }
  }

  function draw([pitch, yaw], styles, progress, showMotion) {
    world.rotation.set(pitch, yaw, 0, 'YXZ')
    for (const [id, { parts, pulse }] of Object.entries(wires)) {
      const { color, opacity, active } = styles[id]
      for (const mesh of parts) {
        mesh.material.color.set(color)
        mesh.material.opacity = opacity
        mesh.scale.set(active ? 1.5 : 1, 1, active ? 1.5 : 1)
      }
      pulse.visible = active && showMotion
      if (pulse.visible) {
        const p = pointOnBlueprintPath(layout.paths[id], progress)
        pulse.position.set(p.x, p.y, p.z)
        pulse.material.color.set(color)
      }
    }
    renderer.render(scene, camera)
  }

  return { setLayout, draw, dispose() { clear(); renderer.dispose() } }
}
