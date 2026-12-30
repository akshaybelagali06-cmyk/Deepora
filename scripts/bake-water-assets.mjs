import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const outputDirectory = resolve(__dirname, '../public/textures')

function createRandom(seed) {
  let state = seed | 0

  return () => {
    state = (state + 0x6d2b79f5) | 0
    let value = Math.imul(state ^ (state >>> 15), 1 | state)
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296
  }
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function smoothstep(edge0, edge1, value) {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

function mix(a, b, t) {
  return a + (b - a) * t
}

const crcTable = new Uint32Array(256)

for (let index = 0; index < 256; index += 1) {
  let value = index
  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
  }
  crcTable[index] = value >>> 0
}

function crc32(buffer) {
  let crc = 0xffffffff
  for (const byte of buffer) {
    crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function makeChunk(type, data) {
  const typeBuffer = Buffer.from(type, 'ascii')
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length, 0)
  const payload = Buffer.concat([typeBuffer, data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(payload), 0)
  return Buffer.concat([length, payload, crc])
}

function encodePng(width, height, channels, pixels) {
  const colorType = channels === 1 ? 0 : channels === 3 ? 2 : 6
  const stride = width * channels
  const raw = Buffer.alloc((stride + 1) * height)

  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * (stride + 1)
    raw[rowOffset] = 0
    pixels.copy(raw, rowOffset + 1, y * stride, (y + 1) * stride)
  }

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8
  header[9] = colorType
  header[10] = 0
  header[11] = 0
  header[12] = 0

  return Buffer.concat([
    signature,
    makeChunk('IHDR', header),
    makeChunk('IDAT', deflateSync(raw, { level: 9 })),
    makeChunk('IEND', Buffer.alloc(0)),
  ])
}

function writePng(name, width, height, channels, pixels) {
  mkdirSync(outputDirectory, { recursive: true })
  const filePath = resolve(outputDirectory, name)
  writeFileSync(filePath, encodePng(width, height, channels, pixels))
  console.log(`wrote ${name} (${width}x${height}, ${channels}ch)`)
}

function wrap(value, period) {
  const result = value % period
  return result < 0 ? result + period : result
}

function hash2D(x, y, seed) {
  let value =
    Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177)
  value = Math.imul(value ^ (value >>> 13), 1274126177)
  value = value ^ (value >>> 16)
  return (value >>> 0) / 4_294_967_296
}

function tileableValueNoise(x, y, period, seed) {
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const tx = x - x0
  const ty = y - y0
  const sx = tx * tx * tx * (tx * (tx * 6 - 15) + 10)
  const sy = ty * ty * ty * (ty * (ty * 6 - 15) + 10)
  const xa = wrap(x0, period)
  const xb = wrap(x0 + 1, period)
  const ya = wrap(y0, period)
  const yb = wrap(y0 + 1, period)
  const v00 = hash2D(xa, ya, seed)
  const v10 = hash2D(xb, ya, seed)
  const v01 = hash2D(xa, yb, seed)
  const v11 = hash2D(xb, yb, seed)
  return mix(mix(v00, v10, sx), mix(v01, v11, sx), sy)
}

function tileableFbm(x, y, basePeriod, octaves, seed) {
  let value = 0
  let amplitude = 0.5
  let normalization = 0
  let period = basePeriod
  let frequency = 1

  for (let octave = 0; octave < octaves; octave += 1) {
    value +=
      tileableValueNoise(x * frequency, y * frequency, period, seed + octave * 131) *
      amplitude
    normalization += amplitude
    amplitude *= 0.5
    frequency *= 2
    period *= 2
  }

  return value / normalization
}

function bakeWaterNormalMap() {
  const size = 1024
  const random = createRandom(0x6a01c5)
  const waves = []

  for (let index = 0; index < 44; index += 1) {
    const nx = Math.round((random() * 2 - 1) * 18)
    const ny = Math.round((random() * 2 - 1) * 18)
    if (nx === 0 && ny === 0) {
      continue
    }
    const frequency = Math.hypot(nx, ny)
    waves.push({
      nx,
      ny,
      amplitude: (0.36 + random() * 0.64) / Math.pow(frequency, 1.35),
      phase: random() * Math.PI * 2,
    })
  }

  const height = new Float32Array(size * size)
  let min = Infinity
  let max = -Infinity

  for (let y = 0; y < size; y += 1) {
    const v = y / size
    for (let x = 0; x < size; x += 1) {
      const u = x / size
      let value = 0
      for (const wave of waves) {
        value +=
          wave.amplitude *
          Math.sin(Math.PI * 2 * (wave.nx * u + wave.ny * v) + wave.phase)
      }
      height[y * size + x] = value
      min = Math.min(min, value)
      max = Math.max(max, value)
    }
  }

  const pixels = Buffer.alloc(size * size * 3)
  const strength = 20

  for (let y = 0; y < size; y += 1) {
    const yDown = (y + size - 1) % size
    const yUp = (y + 1) % size
    for (let x = 0; x < size; x += 1) {
      const xLeft = (x + size - 1) % size
      const xRight = (x + 1) % size
      const derivativeX = (height[y * size + xRight] - height[y * size + xLeft]) * 0.5
      const derivativeY = (height[yUp * size + x] - height[yDown * size + x]) * 0.5
      const normalX = -derivativeX * strength
      const normalY = -derivativeY * strength
      const normalZ = 1
      const inverseLength = 1 / Math.hypot(normalX, normalY, normalZ)
      const offset = (y * size + x) * 3
      pixels[offset] = Math.round(
        clamp(normalX * inverseLength * 0.5 + 0.5, 0, 1) * 255,
      )
      pixels[offset + 1] = Math.round(
        clamp(normalY * inverseLength * 0.5 + 0.5, 0, 1) * 255,
      )
      pixels[offset + 2] = Math.round(
        clamp(normalZ * inverseLength * 0.5 + 0.5, 0, 1) * 255,
      )
    }
  }

  console.log(`normal height range ${min.toFixed(3)}..${max.toFixed(3)}`)
  writePng('water-surface-normal.png', size, size, 3, pixels)
}

function bakeCausticsTile() {
  const size = 512
  const sourceResolution = 720
  const random = createRandom(0xca0571c5)
  const waves = []

  for (let index = 0; index < 26; index += 1) {
    let nx = 0
    let ny = 0
    while (nx === 0 && ny === 0) {
      nx = Math.round((random() * 2 - 1) * 5)
      ny = Math.round((random() * 2 - 1) * 5)
    }
    const frequency = Math.hypot(nx, ny)
    waves.push({
      nx,
      ny,
      amplitude: (0.45 + random() * 0.55) / Math.pow(frequency, 1.15),
      phase: random() * Math.PI * 2,
    })
  }

  const accum = new Float32Array(size * size)
  const displacement = 0.014

  for (let sy = 0; sy < sourceResolution; sy += 1) {
    const v = sy / sourceResolution
    for (let sx = 0; sx < sourceResolution; sx += 1) {
      const u = sx / sourceResolution
      let gradX = 0
      let gradY = 0

      for (const wave of waves) {
        const angle = Math.PI * 2 * (wave.nx * u + wave.ny * v) + wave.phase
        const cosine = Math.cos(angle) * wave.amplitude
        gradX += cosine * wave.nx
        gradY += cosine * wave.ny
      }

      const targetU = wrap(u - gradX * displacement, 1)
      const targetV = wrap(v - gradY * displacement, 1)
      const px = targetU * size - 0.5
      const py = targetV * size - 0.5
      const x0 = Math.floor(px)
      const y0 = Math.floor(py)
      const fx = px - x0
      const fy = py - y0

      const add = (ix, iy, weight) => {
        const wrappedX = ((ix % size) + size) % size
        const wrappedY = ((iy % size) + size) % size
        accum[wrappedY * size + wrappedX] += weight
      }

      add(x0, y0, (1 - fx) * (1 - fy))
      add(x0 + 1, y0, fx * (1 - fy))
      add(x0, y0 + 1, (1 - fx) * fy)
      add(x0 + 1, y0 + 1, fx * fy)
    }
  }

  let average = 0
  for (const value of accum) {
    average += value
  }
  average /= accum.length

  const pixels = Buffer.alloc(size * size)

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const ratio = accum[y * size + x] / average
      const intensity = clamp((ratio - 0.22) / 2.8, 0, 1)
      const shaped = Math.pow(intensity, 1.45)
      pixels[y * size + x] = Math.round(clamp(0.04 + shaped * 0.96, 0, 1) * 255)
    }
  }

  writePng('caustics-tile.png', size, size, 1, pixels)
}

function bakeDetailNoise() {
  const size = 512
  const pixels = Buffer.alloc(size * size * 4)

  for (let y = 0; y < size; y += 1) {
    const v = y / size
    for (let x = 0; x < size; x += 1) {
      const u = x / size
      const red = tileableFbm(u * 4, v * 4, 4, 4, 0x11a1)
      const green = tileableFbm(u * 6, v * 6, 6, 4, 0x22b2)
      const blue = tileableFbm(u * 12, v * 12, 12, 3, 0x33c3)
      const alpha = tileableFbm(u * 8, v * 8, 8, 2, 0x44d4)
      const offset = (y * size + x) * 4
      pixels[offset] = Math.round(clamp(red, 0, 1) * 255)
      pixels[offset + 1] = Math.round(clamp(green, 0, 1) * 255)
      pixels[offset + 2] = Math.round(clamp(blue, 0, 1) * 255)
      pixels[offset + 3] = Math.round(clamp(alpha, 0, 1) * 255)
    }
  }

  writePng('detail-noise.png', size, size, 4, pixels)
}

// Height fields for animal skin. Red: overlapping scales. Green: wrinkles and folds.
// Blue: pores and small bumps. The creature shader turns the slopes into normals.
function bakeSkinDetail() {
  const size = 512
  const pixels = Buffer.alloc(size * size * 3)
  const cells = 24
  const rows = 32

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = x / size
      const v = y / size

      // Each scale is a disc whose rear edge lies over the next row.
      let scale = 0
      for (let row = 0; row < 3; row += 1) {
        const rowIndex = Math.floor(v * rows) - row
        const shift = (((rowIndex % 2) + 2) % 2) * 0.5
        const cellU = u * cells + shift
        const dx = cellU - Math.floor(cellU) - 0.5
        const dy = v * rows - rowIndex - 0.5
        const distance = Math.hypot(dx * 1.05, dy * 0.62)
        if (distance < 0.62) {
          scale = 0.35 + dy * 0.24 + (1 - smoothstep(0.5, 0.62, distance)) * 0.3
          break
        }
      }

      const warp = (tileableFbm(u * 5, v * 5, 5, 3, 11) - 0.5) * 0.9
      const fold = tileableFbm(wrap(u * 9 + warp, 9), v * 9, 9, 4, 23)
      const wrinkle = 1 - Math.abs(fold * 2 - 1) * 1.7

      let nearest = 1
      const poreCells = 40
      const px = Math.floor(u * poreCells)
      const py = Math.floor(v * poreCells)
      for (let oy = -1; oy <= 1; oy += 1) {
        for (let ox = -1; ox <= 1; ox += 1) {
          const cx = wrap(px + ox, poreCells)
          const cy = wrap(py + oy, poreCells)
          const jx = px + ox + 0.2 + 0.6 * hash2D(cx, cy, 71)
          const jy = py + oy + 0.2 + 0.6 * hash2D(cx, cy, 97)
          nearest = Math.min(
            nearest,
            Math.hypot(u * poreCells - jx, v * poreCells - jy),
          )
        }
      }

      const index = (y * size + x) * 3
      pixels[index] = Math.round(clamp(scale, 0, 1) * 255)
      pixels[index + 1] = Math.round(clamp(wrinkle, 0, 1) * 255)
      pixels[index + 2] = Math.round(clamp(1 - nearest * 1.25, 0, 1) * 255)
    }
  }

  writePng('skin-detail.png', size, size, 3, pixels)
}

function bakeMarineSnowAtlas() {
  const grid = 4
  const cell = 128
  const size = grid * cell
  const pixels = Buffer.alloc(size * size * 4, 0)
  const random = createRandom(0x5a0a7)

  for (let index = 0; index < grid * grid; index += 1) {
    const tileX = (index % grid) * cell
    const tileY = Math.floor(index / grid) * cell
    const lobeCount = index % 5 === 0 ? 1 : 2 + Math.floor(random() * 4)
    const lobes = []

    for (let lobe = 0; lobe < lobeCount; lobe += 1) {
      const angle = random() * Math.PI * 2
      const distance = lobe === 0 ? 0 : random() * 0.15
      lobes.push({
        x: 0.5 + Math.cos(angle) * distance,
        y: 0.5 + Math.sin(angle) * distance,
        radius: (lobe === 0 ? 0.22 : 0.1) * (0.55 + random() * 0.85),
        weight: lobe === 0 ? 1 : 0.45 + random() * 0.45,
      })
    }

    const shapeSeed = 0x7000 + index * 17
    const brightness = 0.72 + random() * 0.24

    for (let y = 0; y < cell; y += 1) {
      for (let x = 0; x < cell; x += 1) {
        const u = (x + 0.5) / cell
        const v = (y + 0.5) / cell
        let density = 0

        for (const lobe of lobes) {
          const dx = u - lobe.x
          const dy = v - lobe.y
          const distanceSquared = dx * dx + dy * dy
          density +=
            Math.exp(-distanceSquared / (2 * lobe.radius * lobe.radius)) * lobe.weight
        }

        const edgeFade =
          smoothstep(0.0, 0.08, u) *
          smoothstep(0.0, 0.08, 1 - u) *
          smoothstep(0.0, 0.08, v) *
          smoothstep(0.0, 0.08, 1 - v)
        const grain = 0.55 + 0.45 * tileableFbm(u * 8, v * 8, 8, 3, shapeSeed)
        const alpha = clamp(Math.pow(density * 0.9, 1.15) * grain * edgeFade, 0, 1)
        const light = clamp(brightness * (0.7 + 0.3 * grain), 0, 1)
        const offset = ((tileY + y) * size + tileX + x) * 4
        pixels[offset] = Math.round(light * 255)
        pixels[offset + 1] = Math.round(light * 255)
        pixels[offset + 2] = Math.round(light * 255)
        pixels[offset + 3] = Math.round(alpha * 255)
      }
    }
  }

  writePng('marine-snow-atlas.png', size, size, 4, pixels)
}

bakeWaterNormalMap()
bakeCausticsTile()
bakeDetailNoise()
bakeMarineSnowAtlas()
bakeSkinDetail()
