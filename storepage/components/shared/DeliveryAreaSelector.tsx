'use client'

import { useTranslations } from 'next-intl'
import { DELIVERY_AREAS, findDeliveryArea } from '@/lib/data/deliveryZones'
import type { DeliveryArea } from '@/lib/data/deliveryZones'
import type { ShippingOption } from '@/lib/api/payment'

interface DeliveryAreaSelectorProps {
  shippingOptions: ShippingOption[]
  selectedArea: string | null
  onAreaChange: (area: DeliveryArea, matchedOptionId: string | null) => void
}

const ZONE_LABELS: Record<string, string> = {
  A: 'RM18.00',
  B: 'RM20.00',
  C: 'RM23.00',
}

export function DeliveryAreaSelector({
  shippingOptions,
  selectedArea,
  onAreaChange,
}: DeliveryAreaSelectorProps) {
  const t = useTranslations('DeliveryArea')
  const zoneA = DELIVERY_AREAS.filter((a) => a.zone === 'A')
  const zoneB = DELIVERY_AREAS.filter((a) => a.zone === 'B')
  const zoneC = DELIVERY_AREAS.filter((a) => a.zone === 'C')

  function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const area = findDeliveryArea(e.target.value)
    if (!area) return
    const matched = shippingOptions.find((o) => o.amount === area.amountCents)
    onAreaChange(area, matched?.id ?? null)
  }

  return (
    <select
      value={selectedArea ?? ''}
      onChange={handleChange}
      className="w-full px-4 py-3 rounded-xs border border-lb-line focus:outline-none focus:ring-2 focus:ring-lb-cold focus:border-lb-cold bg-white text-lb-navy cursor-pointer"
    >
      <option value="" disabled>{t('placeholder')}</option>
      <optgroup label={t('zoneLabel', { zone: 'A', price: ZONE_LABELS.A })}>
        {zoneA.map((a) => (
          <option key={a.name} value={a.name}>{a.name}</option>
        ))}
      </optgroup>
      <optgroup label={t('zoneLabel', { zone: 'B', price: ZONE_LABELS.B })}>
        {zoneB.map((a) => (
          <option key={a.name} value={a.name}>{a.name}</option>
        ))}
      </optgroup>
      <optgroup label={t('zoneLabel', { zone: 'C', price: ZONE_LABELS.C })}>
        {zoneC.map((a) => (
          <option key={a.name} value={a.name}>{a.name}</option>
        ))}
      </optgroup>
    </select>
  )
}
