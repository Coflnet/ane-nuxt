import type { OpensearchProductAttribute as ProductAttribute, OpensearchProductDocument as ProductDocument } from '../src/api-client/types.gen'

/** Build a better display name when product.name is just the brand or too generic */
export function productDisplayName(product: ProductDocument): string {
  const name = product.name?.trim()
  const brand = product.brand?.trim()
  const model = product.model?.trim()

  // Clean leading dash artifacts
  const cleanName = (name ?? '').replace(/^[-\s]+/, '').trim()

  // If name is a single word and model exists, the name is likely just a brand/chip marker
  // e.g. name="NVIDIA", brand="Asus", model="GeForce RTX 3070 8GB" -> "Asus GeForce RTX 3070 8GB"
  if (model && (cleanName.split(/\s+/).length <= 1 || cleanName.toLowerCase() === brand?.toLowerCase())) {
    return brand && !model.toLowerCase().startsWith(brand.toLowerCase()) ? `${brand} ${model}` : model
  }
  // Catalogue names can already end with the condition shown on the badge.
  const condition = product.condition?.trim().toLowerCase().replaceAll('_', ' ')
  if (condition && condition !== 'unknown' && cleanName.toLowerCase().endsWith(` ${condition}`)) {
    return cleanName.slice(0, -condition.length).trimEnd()
  }
  return cleanName || brand || 'Unknown'
}

const excludedKeys = new Set([
  'condition', 'title', 'price', 'description', 'name', 'image', 'url', 'id', 'seo_id',
  'ad_uuid', 'adid', 'adtype_id', 'all_image_urls', 'categorytreeattributeids',
  'categorytreeids', 'changed', 'changed_string', 'country', 'district',
  'enddate', 'enddate_string', 'heading', 'mmo', 'org_uuid', 'orgid',
  'p2penabled', 'postcode', 'price_for_display', 'price/amount', 'product_id',
  'published_string', 'segment', 'state', 'shipping', 'delivery', 'service', 'type',
  'manufactureaddress', 'manufacturertradename',
  'orgname', 'orgmainlogo', 'contact/name', 'address',
  'result_list_style2', 'price_reduction_set_date', 'price_reduction_set_date_string',
  'old_price', 'original_price', 'currency',
  'location_id', 'seller_id', 'shop_id', 'user_id', 'item_id',
  'does_not_come_from_search_engine__teaser_attribute', 'teaser_attribute',
  'product_kind', 'case_of', 'specificity',
])

// Two results with the same model name may be different variants.
const variantKeys = new Set([
  'watch_case_size', 'watch_connectivity', 'storage', 'storage_size', 'ram', 'ram_size', 'screen_size', 'size',
  'resolution', 'refresh_rate', 'panel_type', 'color', 'edition', 'platform', 'sealed_product_type', 'article_number',
])

export function getTopAttributes(product: ProductDocument): ProductAttribute[] {
  const variants: ProductAttribute[] = []
  const details: ProductAttribute[] = []
  for (const attr of product.attributes ?? []) {
    const key = attr.key?.toLowerCase()
    const value = attr.value
    if (!key || excludedKeys.has(key) || !value || value === '0' || value === 'null' || value === 'unknown'
      || value.startsWith('http') || value.length > 80) continue
    if (variantKeys.has(key)) variants.push(attr)
    else if (details.length < 4) details.push(attr)
    if (variants.length === 4) return variants
  }
  return variants.concat(details.slice(0, 4 - variants.length))
}
