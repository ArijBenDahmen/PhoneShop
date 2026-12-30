import { BatteryCharging, Headphones, Package, Shield, Smartphone } from 'lucide-react'

function iconOf(product) {
  const name = String(product?.name || '').toLowerCase()
  if (/écouteur|ecouteur|casque|airpod|buds|سماع/.test(name)) return Headphones
  if (/chargeur|câble|cable|adaptateur|batterie|شاحن/.test(name)) return BatteryCharging
  if (/coque|étui|etui|protection|verre|film|غلاف/.test(name)) return Shield
  return product?.category === 'accessory' ? Package : Smartphone
}

export default function ProductArt({ product, className }) {
  if (product?.photo) {
    return <img src={product.photo} alt="" className={className} />
  }
  const Icon = iconOf(product)
  return <Icon className={className} strokeWidth={1.5} aria-hidden="true" />
}
