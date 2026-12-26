'use client'

import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import type { PrincipleMode } from '@/lib/greenhouse-principles'

type Props = {
  mode: PrincipleMode; amount: number; animate: boolean; visible: boolean; reduced: boolean
  cutaway: boolean; resetView: number; label: string; onReady: (ready: boolean) => void
}
type Flow = { curve: THREE.CatmullRomCurve3; points: THREE.Points; phase: number; count: number; transmitted?: boolean }
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

export default function GreenhouseScene(props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const state = useRef(props)
  state.current = props
  const [available, setAvailable] = useState(true)
  useEffect(() => {
    const element = host.current
    if (!element) return
    let renderer: THREE.WebGLRenderer
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }) }
    catch { setAvailable(false); state.current.onReady(false); return }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.shadowMap.autoUpdate = false
    renderer.shadowMap.needsUpdate = true
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.35
    renderer.outputColorSpace = THREE.SRGBColorSpace
    element.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(36, 1, .1, 180)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.set(0, 1.6, 0)
    controls.enableDamping = false
    controls.enablePan = false
    controls.enableZoom = false
    controls.minPolarAngle = .35
    controls.maxPolarAngle = Math.PI / 2 - .06
    // One finger scrolls the page; two fingers rotate on touch screens.
    controls.touches.ONE = null as unknown as THREE.TOUCH
    controls.touches.TWO = THREE.TOUCH.DOLLY_ROTATE
    renderer.domElement.style.touchAction = 'pan-y'
    scene.add(new THREE.HemisphereLight(0xe7f8ff, 0x34432f, 2.6))
    const sun = new THREE.DirectionalLight(0xfff4da, 4)
    sun.position.set(-6, 16, 10); sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 60 })
    sun.shadow.bias = -.001; sun.shadow.normalBias = .04
    scene.add(sun)
    const rim = new THREE.DirectionalLight(0x78d7e8, 2.5); rim.position.set(8, 8, -12); scene.add(rim)
    const model = new THREE.Group(); scene.add(model)
    const materials: THREE.Material[] = [], textures: THREE.Texture[] = []
    function material(color: number, metalness = 0, roughness = .6) {
      const mat = new THREE.MeshStandardMaterial({ color, metalness, roughness })
      materials.push(mat); return mat
    }
    const steel = material(0xc2d2d0, .75, .28), darkSteel = material(0x364a48, .6, .38)
    const concrete = material(0xabb5a5, .05, .85), soil = material(0x25362a, 0, .95)
    const leafMat = material(0x4c994b, .05, .6), fruitMat = material(0xe67338, .1, .35)
    const pipeMat = material(0x273936, .3, .45), waterMat = material(0x4395a6, .4, .25)
    function mesh(geometry: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D = model) {
      const object = new THREE.Mesh(geometry, mat); parent.add(object); object.castShadow = true; object.receiveShadow = true; return object
    }
    function box(w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material, parent?: THREE.Object3D) {
      const object = mesh(new THREE.BoxGeometry(w, h, d), mat, parent); object.position.set(x, y, z); return object
    }
    const beamGeometry = new THREE.CylinderGeometry(1, 1, 1, 6)
    function beam(a: THREE.Vector3, b: THREE.Vector3, radius = .035, mat: THREE.Material = steel, parent: THREE.Object3D = model) {
      const object = mesh(beamGeometry, mat, parent)
      object.position.copy(a).add(b).multiplyScalar(.5)
      object.scale.set(radius, a.distanceTo(b), radius)
      object.quaternion.setFromUnitVectors(v(0, 1, 0), b.clone().sub(a).normalize())
      return object
    }
    box(15.5, .32, 11.5, 0, -.2, 0, concrete)
    box(14.2, .05, 10.2, 0, .005, 0, material(0x59685a, .05, .95))
    const ground = mesh(new THREE.PlaneGeometry(150, 150), new THREE.ShadowMaterial({ opacity: .33 }), scene)
    ground.rotation.x = -Math.PI / 2; ground.position.y = -.38; ground.castShadow = false
    materials.push(ground.material)
    const grid = new THREE.GridHelper(54, 54, 0x385651, 0x25413e)
    grid.position.y = -.4; (grid.material as THREE.Material).transparent = true; (grid.material as THREE.Material).opacity = .26; scene.add(grid)
    const roofY = (x: number) => 4.1 + (1 - Math.abs(((x + 7) % 7) - 3.5) / 3.5) * 2
    for (let z = -5; z <= 5; z += 2) {
      for (const x of [-7, 0, 7]) {
        beam(v(x, 0, z), v(x, 4.1, z), .055)
        box(.2, .12, .2, x, .1, z, steel)
      }
      for (const x of [-7, 0]) {
        beam(v(x, 4.1, z), v(x + 3.5, 6.1, z), .055)
        beam(v(x + 3.5, 6.1, z), v(x + 7, 4.1, z), .055)
        beam(v(x, 4.1, z), v(x + 7, 4.1, z), .027)
        beam(v(x + 1.75, 5.1, z), v(x + 3.5, 4.1, z), .021)
        beam(v(x + 3.5, 4.1, z), v(x + 5.25, 5.1, z), .021)
      }
    }
    for (let x = -7; x <= 7; x += 1.75) beam(v(x, roofY(x), -5), v(x, roofY(x), 5), .03)
    for (const x of [-7, 0, 7]) for (const y of [.2, 2.2, 4.1]) beam(v(x, y, -5), v(x, y, 5), .035)
    for (const z of [-5, 5]) {
      beam(v(-7, .2, z), v(7, .2, z), .04)
      beam(v(-7, 2.2, z), v(7, 2.2, z), .024)
      for (let x = -7; x <= 7; x += 1.75) beam(v(x, .2, z), v(x, roofY(x), z), .026)
    }
    // Transparent glazing is separated from the structure for a clean cutaway view.
    const glazing = new THREE.Group(); model.add(glazing)
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xb1e1df, metalness: .1, roughness: .12, transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1 })
    materials.push(glassMat)
    function panel(points: THREE.Vector3[], parent = glazing) {
      const geometry = new THREE.BufferGeometry().setFromPoints([points[0], points[1], points[2], points[0], points[2], points[3]])
      geometry.computeVertexNormals()
      const object = mesh(geometry, glassMat, parent); object.userData.cutaway = points.every(point => point.y >= 4.1) || points.every(point => point.z === 5) || points.every(point => point.x === 7); object.castShadow = false; object.receiveShadow = false; return object
    }
    for (let z = -5; z < 5; z += 2) {
      for (let x = -7; x < 7; x += 1.75) panel([v(x, roofY(x), z), v(x + 1.75, roofY(x + 1.75), z), v(x + 1.75, roofY(x + 1.75), z + 2), v(x, roofY(x), z + 2)])
      for (const x of [-7, 7]) panel([v(x, .2, z), v(x, 4.1, z), v(x, 4.1, z + 2), v(x, .2, z + 2)])
    }
    for (const z of [-5, 5]) for (let x = -7; x < 7; x += 1.75) panel([v(x, .2, z), v(x + 1.75, .2, z), v(x + 1.75, roofY(x + 1.75), z), v(x, roofY(x), z)])
    const vents: THREE.Group[] = []
    for (const x of [-3.5, 3.5]) for (const z of [-3, 1]) {
      const hinge = new THREE.Group(); hinge.position.set(x, 6.13, z); model.add(hinge)
      const pane = panel([v(0, 0, 0), v(1.75, -1, 0), v(1.75, -1, 1.7), v(0, 0, 1.7)], hinge)
      pane.material = glassMat.clone(); materials.push(pane.material)
      ;(pane.material as THREE.MeshPhysicalMaterial).opacity = .45
      for (const [a, b] of [[v(0,0,0),v(1.75,-1,0)],[v(1.75,-1,0),v(1.75,-1,1.7)],[v(1.75,-1,1.7),v(0,0,1.7)]] as [THREE.Vector3, THREE.Vector3][]) beam(a, b, .035, steel, hinge)
      vents.push(hinge)
    }
    // Repeated crop geometry uses instancing, keeping mobile draw calls low.
    const leafGeometry = new THREE.SphereGeometry(1, 7, 5)
    const leaves = new THREE.InstancedMesh(leafGeometry, leafMat, 6 * 9 * 7)
    leaves.castShadow = true; model.add(leaves)
    const fruits = new THREE.InstancedMesh(new THREE.SphereGeometry(.085, 8, 6), fruitMat, 6 * 9 * 2)
    fruits.castShadow = true; model.add(fruits)
    const dummy = new THREE.Object3D(); let li = 0, fi = 0
    const cropXs = [-5.7, -3.4, -1.1, 1.1, 3.4, 5.7]
    for (const x of cropXs) {
      box(.95, .22, 9.4, x, .17, 0, concrete)
      box(.8, .06, 9.2, x, .31, 0, soil)
      for (let i = 0; i < 9; i++) {
        const z = -4.25 + i * 1.06, height = 1.3 + Math.sin(i * 13 + x) * .16
        beam(v(x, .35, z), v(x, height + .35, z), .018, leafMat)
        for (let j = 0; j < 7; j++) {
          const angle = j * 2.4 + i, y = .6 + j * .14
          dummy.position.set(x + Math.cos(angle) * .2, y, z + Math.sin(angle) * .2)
          dummy.rotation.set(.2 * Math.sin(angle), angle, .4 * Math.cos(angle))
          dummy.scale.set(.33, .07, .15); dummy.updateMatrix(); leaves.setMatrixAt(li++, dummy.matrix)
        }
        for (let j = 0; j < 2; j++) {
          dummy.position.set(x + (j ? .14 : -.14), .84 + j * .27, z + .14)
          dummy.scale.setScalar(1); dummy.updateMatrix(); fruits.setMatrixAt(fi++, dummy.matrix)
        }
      }
    }
    // Wet pad, circulation manifold and four axial fans.
    const padMat = material(0x5b8d85, .15, .85)
    const pad = box(.17, 2.3, 7.8, -7.08, 1.65, 0, padMat)
    for (let z = -3.8; z < 4; z += .22) beam(v(-7.2, .5, z), v(-7.2, 2.8, z), .016, darkSteel)
    beam(v(-7.25, 2.9, -4), v(-7.25, 2.9, 4), .07, pipeMat)
    const fans: THREE.Group[] = []
    for (const z of [-3.2, -1.05, 1.05, 3.2]) {
      const housing = new THREE.Group(); housing.position.set(7.1, 2.3, z); housing.rotation.y = Math.PI / 2; model.add(housing)
      box(1.6, 1.6, .18, 0, 0, 0, darkSteel, housing)
      const ring = mesh(new THREE.TorusGeometry(.66, .06, 8, 32), steel, housing)
      ring.position.z = .14
      const rotor = new THREE.Group(); rotor.position.z = .12; housing.add(rotor); fans.push(rotor)
      for (let i = 0; i < 5; i++) {
        const blade = mesh(new THREE.SphereGeometry(1, 8, 6), steel, rotor)
        const angle = i * Math.PI * 2 / 5
        blade.position.set(Math.cos(angle) * .33, Math.sin(angle) * .33, 0)
        blade.scale.set(.32, .12, .04); blade.rotation.z = angle + .5
      }
      const hub = mesh(new THREE.SphereGeometry(.12, 10, 8), darkSteel, housing); hub.position.z = .2
    }
    const tank = mesh(new THREE.CylinderGeometry(.65, .65, 1.65, 24), material(0xd5ded1, .3, .28))
    tank.position.set(-9, .9, 4)
    const tankRim = mesh(new THREE.TorusGeometry(.63, .04, 6, 24), steel)
    tankRim.rotation.x = Math.PI / 2; tankRim.position.set(-9, 1.75, 4)
    beam(v(-9, .2, 4), v(-9, .2, 5.6), .07, pipeMat)
    beam(v(-9, .2, 5.6), v(6, .2, 5.6), .07, pipeMat)
    const dripPipes = new THREE.Group(); model.add(dripPipes)
    for (const x of cropXs) {
      beam(v(x, .43, 5.6), v(x, .43, -4.5), .035, pipeMat, dripPipes)
      for (let z = -4.25; z < 4.5; z += 1.06) beam(v(x, .43, z), v(x + .18, .43, z), .018, waterMat, dripPipes)
    }
    // A woven screen retracts along the width of each bay.
    const textureCanvas = document.createElement('canvas'); textureCanvas.width = textureCanvas.height = 32
    const ctx = textureCanvas.getContext('2d')!
    ctx.fillStyle = '#72887a'; ctx.fillRect(0, 0, 32, 32)
    ctx.strokeStyle = '#c6d3be'; ctx.lineWidth = 2
    for (let n = 0; n < 32; n += 8) { ctx.beginPath(); ctx.moveTo(n, 0); ctx.lineTo(n, 32); ctx.moveTo(0, n); ctx.lineTo(32, n); ctx.stroke() }
    const shadeTexture = new THREE.CanvasTexture(textureCanvas)
    shadeTexture.wrapS = shadeTexture.wrapT = THREE.RepeatWrapping; shadeTexture.repeat.set(5, 9); shadeTexture.colorSpace = THREE.SRGBColorSpace; textures.push(shadeTexture)
    const shadeMat = new THREE.MeshStandardMaterial({ map: shadeTexture, color: 0x93ad91, side: THREE.DoubleSide, roughness: .95, transparent: true, opacity: .87 }); materials.push(shadeMat)
    const screens: THREE.Mesh[] = []
    for (const x of [-7, 0]) {
      const screen = mesh(new THREE.PlaneGeometry(6.9, 9.7), shadeMat)
      screen.rotation.x = -Math.PI / 2; screen.position.set(x + 3.45, 3.91, 0); screens.push(screen)
      beam(v(x, 3.9, -5), v(x + 7, 3.9, -5), .025)
      beam(v(x, 3.9, 5), v(x + 7, 3.9, 5), .025)
    }
    // Soft particles share one texture and follow deterministic stream paths.
    const spriteCanvas = document.createElement('canvas'); spriteCanvas.width = spriteCanvas.height = 32
    const sc = spriteCanvas.getContext('2d')!, gradient = sc.createRadialGradient(16,16,0,16,16,16)
    gradient.addColorStop(0, '#fff'); gradient.addColorStop(.18, '#ffffff'); gradient.addColorStop(1, '#ffffff00')
    sc.fillStyle = gradient; sc.fillRect(0,0,32,32)
    const sprite = new THREE.CanvasTexture(spriteCanvas); textures.push(sprite)
    const effects: Record<PrincipleMode, THREE.Group> = { ventilation: new THREE.Group(), cooling: new THREE.Group(), shading: new THREE.Group(), irrigation: new THREE.Group() }
    Object.values(effects).forEach(group => scene.add(group))
    const flows: Record<PrincipleMode, Flow[]> = { ventilation: [], cooling: [], shading: [], irrigation: [] }
    function flow(mode: PrincipleMode, points: THREE.Vector3[], color: number, count = 26, phase = 0) {
      const curve = new THREE.CatmullRomCurve3(points)
      const trailMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .3, depthWrite: false }); materials.push(trailMat)
      mesh(new THREE.TubeGeometry(curve, 48, .025, 5, false), trailMat, effects[mode]).castShadow = false
      const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3))
      const mat = new THREE.PointsMaterial({ color, size: .32, map: sprite, transparent: true, opacity: .95, depthWrite: false, blending: THREE.AdditiveBlending }); materials.push(mat)
      const dots = new THREE.Points(geometry, mat); dots.frustumCulled = false; effects[mode].add(dots)
      flows[mode].push({ curve, points: dots, phase, count })
    }
    for (const z of [-3.4, -.8, 2]) {
      flow('ventilation', [v(-8.7,1.4,z),v(-6,1.6,z),v(-3,2.1,z),v(-1,2.7,z)], 0x63d8ed, 24, z)
      for (const x of [-3.5, 3.5]) flow('ventilation', [v(x,2.2,z),v(x+.4,3.6,z),v(x+.8,5,z),v(x+1,6.5,z),v(x+2.6,7.8,z-.5)], 0xf3b773, 22, z + x)
      flow('cooling', [v(-9,1.6,z),v(-7,1.6,z),v(-3,1.8,z),v(2,2,z),v(7,2.3,z),v(9,2.4,z)], 0x72dcf6, 50, z)
    }
    for (const x of [-5.5,-2.5,.5,3.5,6]) {
      flow('shading', [v(x-2.5,9,-3),v(x,6,-1),v(x+1.5,4,1)], 0xffd78d, 15, x)
      flow('shading', [v(x+1.5,3.85,1),v(x+2,2.8,1.7),v(x+2.5,1.4,2.4)], 0xffd78d, 9, x)
      flows.shading[flows.shading.length - 1].transmitted = true
    }
    flow('irrigation', [v(-9,.25,4),v(-9,.25,5.6),v(-3,.25,5.6),v(6,.25,5.6)], 0x6edff6, 32)
    for (const x of cropXs) {
      flow('irrigation', [v(x,.47,5.5),v(x,.47,2),v(x,.47,-4.5)], 0x6edff6, 24, x)
      for (const z of [-3.2,0,3.2]) flow('irrigation', [v(x+.18,.48,z),v(x+.18,.28,z),v(x+.18,.08,z)], 0x9aeaf7, 4, z + x)
    }
    const temp = new THREE.Vector3()
    let width = 1, height = 1, disposed = false, frame = 0, time = 0, last = 0, lastRender = 0
    let currentAmount = state.current.amount, currentMode = state.current.mode, view = state.current.resetView
    let dirty = true, interacting = false, cameraTween = true
    const destination = new THREE.Vector3()
    function frameCamera() {
      const aspect = width / height
      const distance = aspect < 1.2 ? 1.32 : 1
      const positions: Record<PrincipleMode, THREE.Vector3> = {
        ventilation: v(19,14,20), cooling:v(20,10,19), shading:v(15,21,18), irrigation:v(18,17,21),
      }
      destination.copy(positions[state.current.mode]).multiplyScalar(distance * .84)
      cameraTween = true; dirty = true
    }
    function resize() {
      width = element!.clientWidth; height = element!.clientHeight
      if (!width || !height) return
      renderer.setSize(width, height); camera.aspect = width / height; camera.updateProjectionMatrix()
      frameCamera()
      if (!last) { camera.position.copy(destination); controls.update() }
    }
    const observer = new ResizeObserver(resize); observer.observe(element); resize()
    const onStart = () => { interacting = true; cameraTween = false; dirty = true }
    const onEnd = () => { interacting = false; dirty = true }
    const onChange = () => { dirty = true }
    controls.addEventListener('start', onStart); controls.addEventListener('end', onEnd); controls.addEventListener('change', onChange)
    const onLost = (event: Event) => { event.preventDefault(); state.current.onReady(false) }
    const onRestored = () => { dirty = true; state.current.onReady(true) }
    renderer.domElement.addEventListener('webglcontextlost', onLost)
    renderer.domElement.addEventListener('webglcontextrestored', onRestored)
    function draw(now: number) {
      if (disposed) return
      frame = requestAnimationFrame(draw)
      const config = state.current, dt = Math.min((now - last) / 1000 || 0, .05); last = now
      if (!config.visible || document.hidden) return
      if (currentMode !== config.mode || view !== config.resetView) {
        currentMode = config.mode; view = config.resetView; renderer.shadowMap.needsUpdate = true; frameCamera()
      }
      const target = config.amount
      const nextAmount = config.reduced ? target : THREE.MathUtils.damp(currentAmount, target, 8, dt)
      if (Math.abs(nextAmount - currentAmount) > .0001) { dirty = true; renderer.shadowMap.needsUpdate = true }
      currentAmount = nextAmount
      if (config.animate) { time += dt * (.3 + currentAmount * 1.6); dirty = true }
      if (cameraTween && !interacting) {
        if (config.reduced) camera.position.copy(destination)
        else camera.position.lerp(destination, 1 - Math.exp(-dt * 4))
        camera.lookAt(controls.target); dirty = true
        if (camera.position.distanceTo(destination) < .015) cameraTween = false
      }
      // Draw only when active or changed; paused and off-screen scenes do no GPU work.
      if (now - lastRender < 1000 / 30 || (!dirty && element!.dataset.cutaway === String(config.cutaway))) return
      lastRender = now; dirty = false
      element!.dataset.cutaway = String(config.cutaway)
      glassMat.opacity = config.cutaway ? .055 : .22
      glazing.children.forEach(panel => { panel.visible = !config.cutaway || !panel.userData.cutaway })
      vents.forEach(vent => { vent.rotation.z = config.mode === 'ventilation' ? currentAmount * .85 : 0 })
      screens.forEach((screen, i) => {
        const deployment = config.mode === 'shading' ? currentAmount : .015
        screen.scale.x = Math.max(.015, deployment)
        screen.position.x = (i ? 0 : -7) + 3.45 * Math.max(.015, deployment)
      })
      if (config.animate && config.mode === 'cooling') fans.forEach(fan => { fan.rotation.z = -time * 13 })
      padMat.color.setHex(config.mode === 'cooling' && currentAmount > .01 ? 0x4298a7 : 0x5b8d85)
      pad.userData.active = config.mode === 'cooling'
      sun.intensity = config.mode === 'shading' ? 4 - currentAmount * 1.7 : 4
      for (const mode of Object.keys(effects) as PrincipleMode[]) effects[mode].visible = mode === config.mode && config.amount > 0
      for (const flow of flows[config.mode]) {
        if (flow.transmitted) (flow.points.material as THREE.PointsMaterial).opacity = .95 - currentAmount * .8
        const attr = flow.points.geometry.getAttribute('position')
        for (let i = 0; i < flow.count; i++) {
          const progress = ((i / flow.count + time * .16 + flow.phase) % 1 + 1) % 1
          flow.curve.getPointAt(progress, temp); attr.setXYZ(i, temp.x, temp.y, temp.z)
        }
        attr.needsUpdate = true
      }
      renderer.render(scene, camera)
    }
    renderer.render(scene, camera); state.current.onReady(true)
    frame = requestAnimationFrame(draw)
    return () => {
      disposed = true; cancelAnimationFrame(frame); observer.disconnect(); controls.dispose()
      renderer.domElement.removeEventListener('webglcontextlost', onLost)
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored)
      const geometries = new Set<THREE.BufferGeometry>()
      scene.traverse(object => { if ('geometry' in object && object.geometry instanceof THREE.BufferGeometry) geometries.add(object.geometry) })
      geometries.forEach(geometry => geometry.dispose()); materials.forEach(mat => mat.dispose()); textures.forEach(texture => texture.dispose())
      const gridMaterials = Array.isArray(grid.material) ? grid.material : [grid.material]; gridMaterials.forEach(mat => mat.dispose())
      renderer.dispose(); renderer.domElement.remove()
    }
  }, [])
  return available ? <div ref={host} className="greenhouse-webgl" role="img" aria-label={props.label} /> : null
}
