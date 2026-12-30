import { buildShape } from './shapes'

// Shapes take tens of milliseconds, so they are made away from the scrolling thread.
self.onmessage = ({ data: id }: MessageEvent<string>) => {
  try {
    const geometry = buildShape(id)
    const attributes = Object.entries(geometry.attributes).map(
      ([name, { array, itemSize }]) => ({ name, array, itemSize }),
    )
    const index = geometry.getIndex()?.array
    self.postMessage(
      { id, attributes, index },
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
