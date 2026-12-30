/**
 * The sound of the dive: waves above, a low rumble below and a sonar ping now and then.
 * All of it is made in the browser, so only the whale song needs a file.
 */

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1)
  return t * t * (3 - 2 * t)
}

/** Loudness of each layer at a depth, from 0 to 1. */
export function mixAt(depthM: number) {
  return {
    waves: 0.16 * (1 - smooth(4, 60, depthM)),
    rumble: 0.05 + 0.2 * smooth(100, 6_000, depthM),
    song: 0.22 * smooth(5, 40, depthM) * (1 - smooth(500, 1_200, depthM)),
  }
}

function noise(context: AudioContext, seconds: number): AudioBufferSourceNode {
  const buffer = context.createBuffer(
    1,
    context.sampleRate * seconds,
    context.sampleRate,
  )
  const data = buffer.getChannelData(0)
  let last = 0
  for (let i = 0; i < data.length; i += 1) {
    // Brown noise: most of its strength is low, as in the sea.
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02
    data[i] = last * 3.5
  }
  // Blend the ends, so the loop has no click.
  const blend = Math.floor(context.sampleRate * 0.5)
  for (let i = 0; i < blend; i += 1) {
    const t = i / blend
    data[i] = data[i] * t + data[data.length - blend + i] * (1 - t)
  }
  const source = context.createBufferSource()
  source.buffer = buffer
  source.loop = true
  source.loopEnd = seconds - 0.5
  return source
}

function filtered(
  context: AudioContext,
  type: BiquadFilterType,
  frequency: number,
  q = 0.7,
) {
  return new BiquadFilterNode(context, { type, frequency, Q: q })
}

/** Starts the sound and returns a function that fades it out and frees it. */
export function startSoundscape(depth: () => number, songUrl: string): () => void {
  const context = new AudioContext()
  const master = new GainNode(context, { gain: 0 })
  master.connect(context.destination)
  master.gain.linearRampToValueAtTime(1, context.currentTime + 1.5)

  // Two bands of noise swell at different speeds, like waves that never repeat.
  const waves = new GainNode(context, { gain: 0 })
  waves.connect(master)
  const water = noise(context, 9)
  for (const [frequency, speed, depthOf] of [
    [420, 0.11, 0.5],
    [900, 0.17, 0.35],
  ]) {
    const swell = new GainNode(context, { gain: 0.6 })
    const slow = new OscillatorNode(context, { frequency: speed })
    const amount = new GainNode(context, { gain: depthOf })
    slow.connect(amount).connect(swell.gain)
    slow.start()
    water
      .connect(filtered(context, 'bandpass', frequency))
      .connect(swell)
      .connect(waves)
  }
  water.start()

  const rumble = new GainNode(context, { gain: 0 })
  rumble.connect(master)
  const deep = noise(context, 11)
  deep.connect(filtered(context, 'lowpass', 95)).connect(rumble)
  deep.start()

  const echo = new DelayNode(context, { delayTime: 0.62, maxDelayTime: 1 })
  const repeat = new GainNode(context, { gain: 0.42 })
  const dull = filtered(context, 'lowpass', 1_100)
  echo.connect(dull).connect(repeat).connect(echo)
  dull.connect(master)

  const song = new GainNode(context, { gain: 0 })
  song.connect(filtered(context, 'lowpass', 900)).connect(echo)
  let recording: AudioBuffer | null = null
  let closed = false
  fetch(songUrl)
    .then((response) => {
      if (!response.ok) throw new Error(`The whale song returned ${response.status}.`)
      return response.arrayBuffer()
    })
    .then((data) => context.decodeAudioData(data))
    .then((buffer) => {
      recording = buffer
    })
    .catch((error: unknown) => {
      if (!closed) console.error('The whale song did not load.', error)
    })

  let nextPing = 5
  let nextSong = 9
  const tick = () => {
    const now = context.currentTime
    const level = mixAt(depth())
    waves.gain.setTargetAtTime(level.waves, now, 0.8)
    rumble.gain.setTargetAtTime(level.rumble, now, 0.8)
    song.gain.setTargetAtTime(level.song, now, 0.8)
    if (now > nextPing) {
      nextPing = now + 16 + Math.random() * 14
      const tone = new OscillatorNode(context, { frequency: 1_180 })
      const shape = new GainNode(context, { gain: 0 })
      shape.gain.setValueAtTime(0, now)
      shape.gain.linearRampToValueAtTime(0.028, now + 0.015)
      shape.gain.exponentialRampToValueAtTime(0.0001, now + 1.1)
      tone.connect(shape).connect(echo)
      shape.connect(master)
      tone.start()
      tone.stop(now + 1.2)
    }
    if (recording && now > nextSong && level.song > 0.02) {
      nextSong = now + recording.duration + 18 + Math.random() * 25
      const voice = new AudioBufferSourceNode(context, { buffer: recording })
      voice.connect(song)
      voice.start()
    }
  }
  tick()
  const timer = window.setInterval(tick, 250)

  return () => {
    closed = true
    window.clearInterval(timer)
    master.gain.cancelScheduledValues(context.currentTime)
    master.gain.setTargetAtTime(0, context.currentTime, 0.12)
    window.setTimeout(() => void context.close(), 600)
  }
}
