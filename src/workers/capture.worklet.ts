// Copies the microphone's samples, in blocks of 1024, to the note detector.
// AudioWorklet globals are not in TypeScript's DOM library.
declare class AudioWorkletProcessor { readonly port: MessagePort }
declare function registerProcessor(name: string, processor: new () => AudioWorkletProcessor): void

class Capture extends AudioWorkletProcessor {
  private out: MessagePort | null = null
  private block = new Float32Array(1024)
  private filled = 0

  constructor() {
    super()
    this.port.onmessage = (e: MessageEvent<MessagePort>) => { this.out = e.data }
  }

  process(inputs: Float32Array[][]): boolean {
    const samples = inputs[0]?.[0]
    if (samples && this.out) {
      this.block.set(samples, this.filled)
      this.filled += samples.length
      if (this.filled >= this.block.length) {
        this.out.postMessage(this.block, [this.block.buffer])
        this.block = new Float32Array(1024)
        this.filled = 0
      }
    }
    return true
  }
}

registerProcessor('capture', Capture)

export {}
