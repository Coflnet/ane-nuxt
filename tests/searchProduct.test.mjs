import assert from 'node:assert/strict'
import test from 'node:test'
import { getTopAttributes, productDisplayName } from '../utils/searchProduct.ts'

test('cards surface variant details ahead of generic fields without leaking administrative data', () => {
  const attributes = Object.entries({
    seller_id: 'private', condition: 'used', brand: 'Apple', style: 'Sport', material: 'Aluminium', year: '2022',
    watch_case_size: '45mm', watch_connectivity: 'LTE', color: 'Black',
  }).map(([key, value]) => ({ key, value }))
  const product = { brand: 'Apple', model: 'Apple Watch Series 8', attributes }
  assert.equal(productDisplayName(product), product.model)
  assert.equal(productDisplayName({ name: 'iPhone 15 Pro Used', condition: 'used' }), 'iPhone 15 Pro')
  assert.equal(productDisplayName({ name: 'iPhone 15 Pro Used', condition: 'broken' }), 'iPhone 15 Pro Used')
  assert.deepEqual(getTopAttributes(product).map(a => a.value), ['45mm', 'LTE', 'Black', 'Apple'])
  assert.deepEqual(getTopAttributes({ attributes: [...attributes, { key: 'storage', value: '64GB' }] }).map(a => a.value), ['45mm', 'LTE', 'Black', '64GB'])
  assert.deepEqual(getTopAttributes({ attributes: null }), [])
})

test('monitor specs take priority over seller metadata and generic details', () => {
  const attributes = Object.entries({ brand: 'Dell', series: 'UltraSharp', material: 'Metal', year: '2022',
    resolution: '3840x2160', panel_type: 'IPS', refresh_rate: '75Hz',
  }).map(([key, value]) => ({ key, value }))
  assert.deepEqual(getTopAttributes({ attributes }).map(a => a.value), ['3840x2160', 'IPS', '75Hz', 'Dell'])
})
