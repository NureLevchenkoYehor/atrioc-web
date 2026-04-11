import { useEffect, useRef } from 'react'
import { useMap } from 'react-leaflet'
import L from 'leaflet'
import type { AcousticMeasurementZonesResponse, AcousticMeasurementZoneFeature } from '../api/measurements'
import { dbaToColor } from '../utils/colorScale'

type Props = {
  zones?: AcousticMeasurementZonesResponse | null
}

const ZONES_PANE = 'acoustic-zones-pane'

function getFeatureStyle(feature: AcousticMeasurementZoneFeature): L.PathOptions {
  const avgDba = feature.properties?.avgDba ?? 0

  return {
    fillColor: dbaToColor(avgDba),
    fillOpacity: 0.6,
    color: 'transparent',
    opacity: 0,
    weight: 0,
    stroke: false,
  }
}

export function HeatmapLayer({ zones }: Props) {
  const map = useMap()
  const layerRef = useRef<L.GeoJSON | null>(null)
  const isDisposedRef = useRef(false)

  useEffect(() => {
    isDisposedRef.current = false

    const pane = map.getPane(ZONES_PANE) ?? map.createPane(ZONES_PANE)
    pane.style.zIndex = '420'
    pane.style.pointerEvents = 'none'
    pane.style.filter = 'blur(1.2px)'
    pane.style.mixBlendMode = 'multiply'

    const layer = L.geoJSON(undefined, {
      style: (feature: unknown) => getFeatureStyle(feature as AcousticMeasurementZoneFeature),
      pane: ZONES_PANE,
    }).addTo(map)

    layerRef.current = layer

    return () => {
      isDisposedRef.current = true

      if (!layerRef.current) {
        return
      }

      layerRef.current.clearLayers()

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

    layerRef.current.clearLayers()

    if (zones?.features?.length) {
      layerRef.current.addData(zones as never)
    }
  }, [zones])

  return null
}