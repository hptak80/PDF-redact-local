type PromiseTry = <T, A extends unknown[]>(
  fn: (...args: A) => T | PromiseLike<T>,
  ...args: A
) => Promise<T>

const promiseConstructor = Promise as PromiseConstructor & {
  try?: PromiseTry
}

if (typeof promiseConstructor.try !== 'function') {
  promiseConstructor.try = ((fn, ...args) =>
    new Promise((resolve) => {
      resolve(fn(...args))
    })) as PromiseTry
}

type Uint8ArrayWithEncodings = Uint8Array & {
  toHex?: () => string
  toBase64?: () => string
}

const uint8Proto = Uint8Array.prototype as Uint8ArrayWithEncodings

if (typeof uint8Proto.toHex !== 'function') {
  uint8Proto.toHex = function toHex(this: Uint8Array) {
    let hex = ''
    for (const byte of this) {
      hex += byte.toString(16).padStart(2, '0')
    }
    return hex
  }
}

if (typeof uint8Proto.toBase64 !== 'function') {
  uint8Proto.toBase64 = function toBase64(this: Uint8Array) {
    let binary = ''
    for (const byte of this) {
      binary += String.fromCharCode(byte)
    }
    return btoa(binary)
  }
}

const uint8Constructor = Uint8Array as typeof Uint8Array & {
  fromBase64?: (value: string) => Uint8Array
}

if (typeof uint8Constructor.fromBase64 !== 'function') {
  uint8Constructor.fromBase64 = (value: string) => {
    const binary = atob(value)
    const bytes = new Uint8Array(binary.length)
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index)
    }
    return bytes
  }
}
