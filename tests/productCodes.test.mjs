import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { prepareZXingModule as prepareReader } from 'zxing-wasm/reader'
import { prepareZXingModule as prepareWriter, writeBarcode } from 'zxing-wasm/writer'
import { readProductCodes } from '../utils/productCodes.ts'

prepareReader({ overrides: { wasmBinary: readFileSync(new URL(import.meta.resolve('zxing-wasm/reader/zxing_reader.wasm'))) } })
prepareWriter({ overrides: { wasmBinary: readFileSync(new URL(import.meta.resolve('zxing-wasm/writer/zxing_writer.wasm'))) } })

const ean = '4003773013235'
const gtin = `0${ean}`

test('reads retail codes from generated EAN, UPC and ISBN images', async () => {
  const fixtures = [
    ['EAN13', ean, ean],
    ['EAN8', '96385074', '96385074'],
    ['UPCA', '036000291452', '036000291452'],
    ['UPCE', '04252614', '042100005264'],
    ['EAN13', '9780306406157', '9780306406157'],
    ['ITF14', gtin, gtin],
  ]
  for (const [format, text, expected] of fixtures) {
    const result = await writeBarcode(text, { format, scale: 3 })
    const codes = await readProductCodes(result.image)
    assert.deepEqual(codes.map(code => code.padStart(14, '0')), [expected.padStart(14, '0')], format)
  }
})

test('extracts only the GTIN from GS1 QR and Data Matrix image payloads', async () => {
  for (const [format, text] of [
    ['QRCode', `https://id.gs1.org/01/${gtin}/21/seller-serial?source=private`],
    ['DataMatrix', `(01)${gtin}(10)lot`],
  ]) {
    const result = await writeBarcode(text, { format, scale: 3 })
    assert.deepEqual(await readProductCodes(result.image), [gtin])
  }
})

test('ignores invalid checksums and arbitrary QR content', async () => {
  for (const [format, text] of [
    ['QRCode', `${ean.slice(0, -1)}1`],
    ['QRCode', `https://example.org/products/${ean}`],
    ['QRCode', `https://owner:secret@example.org/01/${gtin}`],
    ['QRCode', `https://example.org/01/${gtin}0`],
    ['QRCode', '00000000000000'],
    ['Code128', ean],
  ]) {
    const result = await writeBarcode(text, { format, scale: 3 })
    assert.deepEqual(await readProductCodes(result.image), [])
  }
})

test('reads the same code from a rotated label image', async () => {
  const { symbol: { width, height, data } } = await writeBarcode(ean, { format: 'EAN13', scale: 3 })
  const rotated = new Uint8ClampedArray(4 * data.length)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const destination = 4 * (x * height + height - 1 - y)
      const shade = data[y * width + x]
      rotated.set([shade, shade, shade, 255], destination)
    }
  }
  assert.deepEqual(await readProductCodes({ data: rotated, width: height, height: width }), [ean])
})
