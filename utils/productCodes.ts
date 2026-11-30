import { readBarcodes } from 'zxing-wasm/reader'

function validGtin(value: string): boolean {
  if (!/^(?:\d{8}|\d{12,14})$/.test(value) || !/[1-9]/.test(value)) return false
  let sum = 0
  for (let i = value.length - 2, weight = 3; i >= 0; i--, weight = 4 - weight) {
    sum += Number(value[i]) * weight
  }
  return (10 - sum % 10) % 10 === Number(value.at(-1))
}

function gs1Gtin(text: string): string | undefined {
  // GS1 element strings may carry lot or serial information after the GTIN.
  const element = /^\(01\)(\d{14})(?=$|\(\d{2,4}\))/.exec(text)?.[1]
  if (element) return element

  // Read the GTIN directly from the Digital Link pathname.
  if (!/^https?:\/\//i.test(text)) return undefined
  try {
    const url = new URL(text)
    if (url.username || url.password) return undefined
    return /(?:^|\/)01\/(\d{14})(?=\/|$)/.exec(url.pathname)?.[1]
  }
  catch {
    return undefined
  }
}

export async function readProductCodes(image: Blob | ImageData): Promise<string[]> {
  const barcodes = await readBarcodes(image, {
    formats: ['EAN8', 'EAN13', 'ISBN', 'UPCA', 'UPCE', 'ITF14', 'QRCode', 'DataMatrix', 'Code128'],
    textMode: 'HRI',
    maxNumberOfSymbols: 8,
  })
  const codes = new Map<string, string>()
  for (const barcode of barcodes) {
    if (!barcode.isValid) continue
    const text = barcode.text.trim()
    let code = barcode.format === 'Code128' ? gs1Gtin(text) : gs1Gtin(text) ?? text
    if (barcode.format === 'UPCE') {
      // Normalize ZXing's expanded UPC-A to twelve digits before checking it.
      if (code?.length === 13 && code.startsWith('0')) code = code.slice(1)
      if (code?.length !== 12) continue
    }
    if (!code || !validGtin(code)) continue
    const identity = code.padStart(14, '0')
    if (!codes.has(identity)) codes.set(identity, code)
  }
  return [...codes.values()]
}
