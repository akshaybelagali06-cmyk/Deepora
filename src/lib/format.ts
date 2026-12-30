const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })

export const metres = (value: number) => `${whole.format(value)} m`

/** Sizes read best in the unit people would use for them. */
export function sizeText(sizeM: number): string {
  if (sizeM < 0.01) return `${Number((sizeM * 1_000).toPrecision(2))} mm`
  if (sizeM < 1) return `${Number((sizeM * 100).toPrecision(3))} cm`
  return `${Number(sizeM.toPrecision(3))} m`
}

export function depthText(
  minM: number | null,
  maxM: number | null,
  atM: number,
): string {
  if (minM !== null && maxM !== null) {
    return `${whole.format(minM)} to ${metres(maxM)}`
  }
  if (maxM !== null) return `Down to ${metres(maxM)}`
  return `Seen at ${metres(atM)}`
}
