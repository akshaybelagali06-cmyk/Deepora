import { buildShape } from './shapes'

// Shapes take tens of milliseconds, so they are made away from the scrolling thread.
self.onmessage = ({
  data: { id, detail },
}: MessageEvent<{ id: string; detail: number }>) => {
  try {
    const geometry = buildShape(id, detail)
    const attributes = Object.entries(geometry.attributes).map(
      ([name, { array, itemSize }]) => ({ name, array, itemSize }),
    )
    const index = geometry.getIndex()?.array
    self.postMessage(
      { id, attributes, index, groups: geometry.groups },
      {
        transfer: [
          ...attributes.map(({ array }) => array.buffer as ArrayBuffer),
          ...(index ? [index.buffer as ArrayBuffer] : []),
        ],
      },
    )
  } catch (error) {
    self.postMessage({ id, error: String(error) })
  }
}
