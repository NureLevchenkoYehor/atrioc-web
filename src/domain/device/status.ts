export type DeviceStatus = 'in_stock' | 'deployed' | 'fixing' | 'decommissioned'

export const DEVICE_STATUS_LABELS: Record<DeviceStatus, string> = {
  in_stock: 'In stock',
  deployed: 'Deployed',
  fixing: 'Under repair',
  decommissioned: 'Decommissioned',
}

export const DEVICE_STATUS_OPTIONS: { value: DeviceStatus; label: string }[] = [
  { value: 'in_stock', label: 'In stock' },
  { value: 'deployed', label: 'Deployed' },
  { value: 'fixing', label: 'Under repair' },
  { value: 'decommissioned', label: 'Decommissioned' },
]