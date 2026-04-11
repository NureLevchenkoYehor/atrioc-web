import { useEffect, useRef } from 'react'
import { useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet.heat'

type Props = {
  points: Array<[number, number, number]>
}

export function HeatmapLayer({ points }: Props) {
  const map = useMap()
  const layerRef = useRef<L.HeatLayer | null>(null)
  const isDisposedRef = useRef(false)

  useEffect(() => {
    isDisposedRef.current = false
    const layer = L.heatLayer([], {
      radius: 25,
      blur: 15,
      maxZoom: 17,
      max: 1,
      gradient: {
        0.4: 'blue',
        0.6: 'cyan',
        0.7: 'lime',
        0.8: 'yellow',
        1: 'red',
      },
    }).addTo(map)

    layerRef.current = layer

    return () => {
      isDisposedRef.current = true

      if (!layerRef.current) {
        return
      }

      const internalLayer = layerRef.current as L.HeatLayer & { _frame?: number | null }

      if (internalLayer._frame !== undefined && internalLayer._frame !== null) {
        L.Util.cancelAnimFrame(internalLayer._frame)
        internalLayer._frame = null
      }

      layerRef.current.setLatLngs([])

      if (map.hasLayer(layerRef.current)) {
        map.removeLayer(layerRef.current)
      }

      layerRef.current = null
    }
  }, [map])

  useEffect(() => {
    if (!layerRef.current || isDisposedRef.current) {
      return
    }

    const normalizedPoints = points.map(([lat, lng, intensity]) => [lat, lng, Math.max(0, Math.min(intensity, 1))] as [number, number, number])
    layerRef.current.setLatLngs(normalizedPoints)
  }, [points])

  return null
}