import { MathUtils, Vector3 } from 'three'
import type { Object3D } from 'three'
import type { Act, Beat, ModelSpec } from '../models/types'
import type { ActorUniforms } from './creatureMaterial'
import { emitGlow } from './glowBurst'
import { addWake, stage, world } from './world'

const TAU = Math.PI * 2
const { clamp, damp, lerp } = MathUtils

export type ActorState = 'idle' | 'curious' | 'alert' | 'special' | 'escape' | 'return'

export interface ActorPlace {
  x: number
  /** Distance below the surface. */
  y: number
  z: number
}

export interface Actor {
  state: ActorState
  position: Vector3
  home: Vector3
  yaw: number
  /** Plays the animal's special behaviour from the start. */
  perform: () => void
  /** Plays one part's movement for a few seconds. */
  play: (act: Act) => void
  update: (dt: number, focused: boolean, quiet: boolean, reducedMotion: boolean) => void
}

const NOTICE_RADIUS = 1.5
const away = new Vector3()
const steer = new Vector3()
const burstAt = new Vector3()

const random = (min: number, max: number) => min + Math.random() * (max - min)
const ease = (t: number) => t * t * (3 - 2 * t)

/** Strength of a timed movement: eases in and out at its ends. */
function beatAt(beat: Beat, time: number): number {
  const edge = Math.min(0.9, (beat.to - beat.from) / 2.5)
  return (
    ease(clamp((time - beat.from) / edge, 0, 1)) *
    ease(clamp((beat.to - time) / edge, 0, 1)) *
    (beat.amount ?? 1)
  )
}

/**
 * One animal's behaviour. Everything here is plain numbers and reused vectors, so an
 * update allocates nothing.
 */
export function createActor(
  spec: ModelSpec,
  uniforms: ActorUniforms,
  body: Object3D,
  place: ActorPlace,
  length: number,
): Actor {
  const { motion, habit, notice } = spec
  const home = new Vector3(place.x, -place.y, place.z)
  const position = home.clone()
  const velocity = new Vector3()
  const target = home.clone()
  const drag = new Vector3()
  const acts = new Map<Act, number>()
  const moves = habit === 'cruise'
  const cruise = (motion.speed ?? 0.16) * length
  // Big bodies turn and beat slowly.
  const agility = clamp(1.6 / length, 0.35, 1.8)
  const range = clamp(stage.viewWidth / 2 - length * 0.2, 0.5, 4.2)

  let side = Math.random() < 0.5 ? -1 : 1
  let yaw = side > 0 ? 0 : Math.PI
  let turnRate = 0
  let roll = 0
  let pitch = 0
  let swimPhase = Math.random() * TAU
  let flapPhase = Math.random() * TAU
  let swayPhase = Math.random() * TAU
  let pulsePhase = Math.random()
  let throttle = 1
  let throttleGoal = 1
  let effort = 0
  let wait = random(2, 6)
  let clock = 0
  let special = -1
  let specialEnds = 0
  let solo: Act | null = null
  let soloTime = 0
  let burstTimer = 0
  let spin = 0
  let wakeTimer = 0
  let calmAfter = 0
  const seed = Math.random() * 100

  for (const beat of spec.special) specialEnds = Math.max(specialEnds, beat.to)
  if (moves) position.x += random(-range, range) * 0.4
  body.position.copy(position)

  const actor: Actor = {
    state: 'idle',
    position,
    home,
    yaw,
    perform: () => {
      special = 0
      solo = null
      actor.state = 'special'
    },
    play: (act) => {
      solo = act
      soloTime = 0
      if (act === 'burst') burstTimer = 0
    },
    update,
  }

  function chooseTarget() {
    side = position.x > home.x ? -1 : 1
    target.set(
      home.x + side * random(range * 0.55, range),
      home.y + random(-0.35, 0.35),
      home.z + random(-0.9, 0.5),
    )
  }
  chooseTarget()

  function react(dt: number) {
    if (special >= 0 || calmAfter > 0) {
      calmAfter -= dt
      return
    }
    if (!stage.pointerActive) return
    away.copy(position).sub(stage.pointerWorld)
    away.z = 0
    const near = away.length() < NOTICE_RADIUS + length * 0.35
    if (actor.state === 'idle' && near) {
      actor.state = 'curious'
      clock = 0
    } else if (actor.state === 'curious') {
      clock += dt
      if (!near) actor.state = 'idle'
      else if (clock > 0.5) {
        actor.state = 'alert'
        clock = 0
      }
    } else if (actor.state === 'alert') {
      clock += dt
      const startled = notice === 'flee' && (clock > 0.4 || stage.pointerSpeed > 2.5)
      if (startled) {
        actor.state = 'escape'
        clock = 0
        away.normalize()
        target.copy(position).addScaledVector(away, 1.8 + length * 0.6)
        target.z = home.z - 1.2
      } else if (clock > 3.5 && !near) actor.state = 'return'
    } else if (actor.state === 'escape') {
      clock += dt
      if (clock > 1.7) {
        actor.state = 'return'
        clock = 0
      }
    }
    if (actor.state === 'return') {
      clock += dt
      if (clock > 2) {
        actor.state = 'idle'
        calmAfter = random(3, 7)
        chooseTarget()
      }
    }
  }

  function update(
    dt: number,
    focused: boolean,
    quiet: boolean,
    reducedMotion: boolean,
  ) {
    acts.clear()
    if (special >= 0) {
      special += dt
      for (const beat of spec.special) {
        const amount = beatAt(beat, special)
        if (amount > 0) acts.set(beat.act, Math.max(acts.get(beat.act) ?? 0, amount))
      }
      if (special > specialEnds) {
        special = -1
        actor.state = 'idle'
        calmAfter = 4
      }
    }
    if (solo) {
      soloTime += dt
      acts.set(
        solo,
        Math.max(acts.get(solo) ?? 0, beatAt({ act: solo, from: 0, to: 4 }, soloTime)),
      )
      if (soloTime > 4) solo = null
    }

    if (reducedMotion) {
      // Still water: poses and light change at once, nothing travels.
      if (focused) position.copy(home)
      actor.yaw = 0
      body.rotation.set(0, 0, 0)
      body.position.copy(position)
      uniforms.uPose.value = (acts.get('pose') ?? 0) > 0 ? 1 : 0
      uniforms.uFlash.value.x = (acts.get('flash') ?? 0) > 0 ? 0.8 : 0
      uniforms.uFlash.value.y = 0.3
      turnParts(1)
      return
    }

    react(dt)
    const noticed = actor.state === 'alert' || actor.state === 'curious'
    const alert = actor.state === 'alert' ? 1 : 0
    const escaping = actor.state === 'escape' && !focused ? 1 : 0

    // Swim faster, slower or stop, at uneven times.
    wait -= dt
    if (wait < 0) {
      wait = random(2.5, 8)
      throttleGoal = Math.random() < 0.28 ? 0.12 : random(0.55, 1.35)
    }
    throttle = damp(throttle, throttleGoal, 0.8, dt)
    // A met animal darts less far, so it stays inside the picture.
    const dart = (acts.get('dart') ?? 0) * (focused ? 0.4 : 1)
    const lunge = Math.max(
      acts.get('charge') ?? 0,
      notice === 'charge' ? alert * 0.5 : 0,
    )

    if (focused) {
      // Swims on the spot, side on, so visitors can look around it.
      steer.copy(home).sub(position)
      position.addScaledVector(steer, 1 - Math.exp(-2.2 * dt))
    } else if (moves || escaping || actor.state === 'return') {
      if (actor.state === 'return' && !moves) target.copy(home)
      steer.copy(target).sub(position)
      const gap = steer.length()
      if (gap < 0.35 + length * 0.12 && moves && !escaping) chooseTarget()
      const goalSpeed = escaping
        ? 2.2 + length * 0.4
        : moves
          ? cruise * throttle * (noticed && notice === 'freeze' ? 0.1 : 1)
          : Math.min(gap, 0.8)
      if (gap > 0.001) steer.multiplyScalar(goalSpeed / gap)
      velocity.x = damp(velocity.x, steer.x, escaping ? 5 : 1.4 * agility, dt)
      velocity.y = damp(velocity.y, steer.y, escaping ? 5 : 1.1, dt)
      velocity.z = damp(velocity.z, steer.z, escaping ? 5 : 1.1, dt)
      position.addScaledVector(velocity, dt)
    } else {
      velocity.multiplyScalar(Math.exp(-2 * dt))
      steer.copy(home).sub(position)
      position.addScaledVector(steer, 1 - Math.exp(-0.9 * dt))
    }

    const speed = velocity.length()
    // Heading turns towards the direction of travel, never sideways like a toy.
    let heading = yaw
    if (habit === 'fixed') heading = yaw
    else if (focused) heading = Math.cos(yaw) >= 0 ? 0.38 : Math.PI - 0.38
    else if (moves || escaping) {
      if (speed > 0.02) heading = Math.atan2(-velocity.z, velocity.x)
      // Curious animals look at the visitor before they move on.
      if (noticed && notice === 'curious') {
        heading = stage.pointerWorld.x > position.x ? -0.35 : Math.PI + 0.35
      }
    } else if (noticed && notice === 'charge') heading = -Math.PI / 2 + 0.5 * side
    const off = Math.atan2(Math.sin(heading - yaw), Math.cos(heading - yaw))
    // Being met is worth a quicker turn, so visitors never wait behind a tail.
    const quick = escaping ? 6 : focused ? Math.max(1.9, 1.5 * agility) : 1.5 * agility
    const turnGoal = clamp(off * 1.8, -1, 1) * quick
    turnRate = damp(turnRate, turnGoal, 3, dt)
    yaw += turnRate * dt
    actor.yaw = yaw

    // Banks into turns and points its nose up or down.
    roll = damp(roll, clamp(-turnRate * 0.35, -0.6, 0.6) * (moves ? 1 : 0.4), 3, dt)
    const climb = speed > 0.05 ? Math.asin(clamp(velocity.y / speed, -0.5, 0.5)) : 0
    pitch = damp(pitch, moves ? climb : (acts.get('nod') ?? 0) * 0.5, 2, dt)

    effort = damp(
      effort,
      clamp(
        (focused ? 0.75 : moves ? 0.35 + throttle * 0.6 : 0.8) +
          escaping * 1.4 +
          dart * 1.2 +
          Math.abs(turnRate) * 0.12,
        0.2,
        2.4,
      ),
      2.5,
      dt,
    )
    const rate = effort * (quiet ? 0.5 : 1)
    swimPhase += dt * TAU * (motion.swim?.[2] ?? 0) * rate
    flapPhase +=
      dt * TAU * (motion.flap?.[1] ?? 0) * (0.5 + 0.5 * rate + (acts.get('flap') ?? 0))
    swayPhase += dt * TAU * (motion.sway?.[1] ?? 0) * 0.5
    pulsePhase +=
      dt * (motion.pulse?.[2] ?? 0) * (0.6 + 0.4 * rate + (acts.get('pump') ?? 0))

    uniforms.uWave.value.x = (motion.swim?.[0] ?? 0) * (0.35 + 0.65 * effort)
    uniforms.uWave.value.z = swimPhase
    uniforms.uFlap.value.x =
      (motion.flap?.[0] ?? 0) * (0.7 + 0.3 * effort + 0.5 * (acts.get('flap') ?? 0))
    uniforms.uFlap.value.y = flapPhase
    uniforms.uSway.value.y = swayPhase
    uniforms.uBend.value = damp(
      uniforms.uBend.value,
      clamp(turnRate * 0.35, -0.5, 0.5) * (moves ? 1 : 0),
      3,
      dt,
    )

    // A quick squeeze, then a long glide.
    const beat = pulsePhase % 1
    const squeeze = beat < 0.28 ? ease(beat / 0.28) : 1 - ease((beat - 0.28) / 0.72)
    uniforms.uPulse.value.x = (motion.pulse?.[0] ?? 0) * (squeeze + 0.35 * escaping)
    const lift =
      habit === 'pulse'
        ? (squeeze - 0.42) * (motion.pulse?.[0] ?? 0) * length * 0.55
        : 0

    const t = world.uTime.value + seed
    const drift = habit === 'fixed' || habit === 'crawl' ? 0 : 1
    // Loose parts lag behind the body.
    steer.copy(velocity).multiplyScalar(-0.16 / length)
    steer.y -= lift * 0.5
    steer.applyAxisAngle(body.up, -yaw)
    drag.lerp(steer, 1 - Math.exp(-2 * dt))
    uniforms.uDrag.value.copy(drag)

    spin += (acts.get('spin') ?? 0) * dt * 2.2
    const rise = acts.get('rise') ?? 0
    body.position.set(
      position.x +
        drift * Math.sin(t * 0.31) * 0.05 +
        (habit === 'crawl' && !focused ? Math.sin(t * 0.05) * 0.5 : 0),
      position.y +
        drift * Math.sin(t * 0.47 + 1) * 0.05 +
        lift +
        rise * (focused ? 0.16 : 0.55) * length,
      position.z + lunge * (focused ? 0.3 * Math.min(length, 2) : 1.4),
    )
    body.position.x += dart * 0.7 * Math.cos(yaw) * length * 0.6
    const lean = notice === 'withdraw' ? alert * -0.12 : 0
    body.rotation.set(
      roll + drift * Math.sin(t * 0.37) * 0.03,
      yaw + spin,
      pitch + lean + drift * Math.sin(t * 0.29) * 0.03,
      'YXZ',
    )

    light(dt, alert, escaping)
    turnParts(1 - Math.exp(-4 * dt))
    uniforms.uPose.value = damp(
      uniforms.uPose.value,
      Math.max(acts.get('pose') ?? 0, notice === 'withdraw' ? alert * 0.8 : 0),
      3.2,
      dt,
    )

    wakeTimer -= dt
    if (speed > 0.5 && wakeTimer < 0) {
      wakeTimer = 0.35
      addWake(body.position, clamp(speed * 0.4, 0.2, 1))
    }
  }

  function light(dt: number, alert: number, escaping: number) {
    const flash = uniforms.uFlash.value
    flash.x = damp(
      flash.x,
      Math.max(
        acts.get('flash') ?? 0,
        notice === 'flash' || notice === 'charge' ? Math.max(alert, escaping) * 0.8 : 0,
      ),
      5,
      dt,
    )
    if (flash.x > 0.01) flash.y += dt * (spec.glow?.speed ?? 0.8)

    const burst = acts.get('burst') ?? 0
    if (burst > 0.1 && spec.source) {
      burstTimer -= dt
      if (burstTimer < 0) {
        burstTimer = 0.05
        burstAt.set(...spec.source)
        burstAt.y += random(-0.06, 0.06)
        burstAt.z *= Math.random() < 0.5 ? -1 : 1
        body.localToWorld(burstAt)
        emitGlow(burstAt, length, uniforms.uFlashColor.value)
      }
    }
  }

  function turnParts(k: number) {
    for (let part = 0; part < 2; part += 1) {
      const amount = acts.get(part === 0 ? 'part1' : 'part2') ?? 0
      const turn = spec.turns?.[part]
      const value = uniforms.uPartTurn.value[part]
      if (turn) {
        value.x = lerp(value.x, turn[0] * amount, k)
        value.y = lerp(value.y, turn[1] * amount, k)
        value.z = lerp(value.z, turn[2] * amount, k)
      }
    }
    // A dropped arm tip or sac drifts down and away, still glowing, then grows back.
    const drop = acts.get('drop1') ?? 0
    const shift = uniforms.uPartShift.value[0]
    shift.set(-0.28 * drop, -0.34 * drop * drop, 0.12 * drop)
    if (drop > 0)
      uniforms.uPartTurn.value[0].z = Math.sin(world.uTime.value * 9) * 0.5 * drop
  }

  return actor
}
