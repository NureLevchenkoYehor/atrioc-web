import { useEffect, useRef } from 'react'
import { useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet.heat'

type Props = {
  points: Array<[number, number, number]>
}

export function HeatmapLayer({ points }: Props) {
  const map = useMap()
  const heatLayerRef = useRef<L.HeatLayer | null>(null)

  useEffect(() => {
    heatLayerRef.current = L.heatLayer([], {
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

    return () => {
      heatLayerRef.current?.remove()
      heatLayerRef.current = null
    }
  }, [map])

  useEffect(() => {
    heatLayerRef.current?.setLatLngs(points)
  }, [points])

  return null
}
