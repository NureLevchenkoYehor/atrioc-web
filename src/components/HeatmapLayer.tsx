import { useEffect, useRef } from 'react'
import { useMap } from 'react-leaflet'
import L from 'leaflet'

type Props = {
  points: Array<[number, number, number]>
}

const HEAT_RADIUS = 28
const HEAT_MAX_ZOOM = 17

function getHeatColor(intensity: number) {
  if (intensity <= 0.4) return '#2563eb'
  if (intensity <= 0.6) return '#06b6d4'
  if (intensity <= 0.7) return '#84cc16'
  if (intensity <= 0.8) return '#facc15'
  return '#ef4444'
}

export function HeatmapLayer({ points }: Props) {
  const map = useMap()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const contextRef = useRef<CanvasRenderingContext2D | null>(null)
  const frameRef = useRef<number | null>(null)
  const pointsRef = useRef(points)

  useEffect(() => {
    pointsRef.current = points
  }, [points])

  useEffect(() => {
    const canvas = L.DomUtil.create('canvas', 'leaflet-heatmap-layer leaflet-layer') as HTMLCanvasElement
    canvas.style.position = 'absolute'
    canvas.style.pointerEvents = 'none'
    canvas.style.transformOrigin = '50% 50%'
    canvas.style.mixBlendMode = 'screen'

    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) {
      return undefined
    }

    canvasRef.current = canvas
    contextRef.current = context

    const pane = map.getPanes().overlayPane
    pane.appendChild(canvas)

    const syncCanvasSize = () => {
      const size = map.getSize()
      canvas.width = size.x
      canvas.height = size.y
      L.DomUtil.setPosition(canvas, map.containerPointToLayerPoint([0, 0]))
    }

    const draw = () => {
      frameRef.current = null

      if (!canvas.parentNode || !contextRef.current) {
        return
      }

      syncCanvasSize()

      const drawingContext = contextRef.current
      drawingContext.clearRect(0, 0, canvas.width, canvas.height)
      drawingContext.globalCompositeOperation = 'lighter'

      const zoom = map.getZoom()
      const zoomScale = 1 / Math.pow(2, Math.max(0, Math.min(HEAT_MAX_ZOOM - zoom, 12)))
      const radius = Math.max(12, HEAT_RADIUS * (0.75 + zoomScale))

      for (const [latitude, longitude, intensity] of pointsRef.current) {
        const point = map.latLngToContainerPoint([latitude, longitude])

        if (
          point.x < -radius ||
          point.y < -radius ||
          point.x > canvas.width + radius ||
          point.y > canvas.height + radius
        ) {
          continue
        }

        const normalizedIntensity = Math.max(0, Math.min(intensity, 1))
        const color = getHeatColor(normalizedIntensity)
        const gradient = drawingContext.createRadialGradient(point.x, point.y, 0, point.x, point.y, radius)

        gradient.addColorStop(0, color)
        gradient.addColorStop(0.6, color)
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0)')

        drawingContext.fillStyle = gradient
        drawingContext.fillRect(point.x - radius, point.y - radius, radius * 2, radius * 2)
      }
    }

    const scheduleDraw = () => {
      if (frameRef.current !== null) {
        return
      }

      frameRef.current = window.requestAnimationFrame(draw)
    }

    const handleMapChange = () => {
      syncCanvasSize()
      scheduleDraw()
    }

    syncCanvasSize()
    scheduleDraw()

    map.on('moveend', handleMapChange)
    map.on('zoomend', handleMapChange)
    map.on('resize', handleMapChange)
    map.on('viewreset', handleMapChange)

    return () => {
      if (frameRef.current !== null) {
        window.cancelAnimationFrame(frameRef.current)
        frameRef.current = null
      }

      map.off('moveend', handleMapChange)
      map.off('zoomend', handleMapChange)
      map.off('resize', handleMapChange)
      map.off('viewreset', handleMapChange)

      canvas.remove()
      canvasRef.current = null
      contextRef.current = null
    }
  }, [map])

  useEffect(() => {
    if (!canvasRef.current || !contextRef.current) {
      return
    }

    const canvas = canvasRef.current
    const drawingContext = contextRef.current

    drawingContext.clearRect(0, 0, canvas.width, canvas.height)
    drawingContext.globalCompositeOperation = 'lighter'

    const zoom = map.getZoom()
    const zoomScale = 1 / Math.pow(2, Math.max(0, Math.min(HEAT_MAX_ZOOM - zoom, 12)))
    const radius = Math.max(12, HEAT_RADIUS * (0.75 + zoomScale))

    for (const [latitude, longitude, intensity] of points) {
      const point = map.latLngToContainerPoint([latitude, longitude])

      if (
        point.x < -radius ||
        point.y < -radius ||
        point.x > canvas.width + radius ||
        point.y > canvas.height + radius
      ) {
        continue
      }

      const normalizedIntensity = Math.max(0, Math.min(intensity, 1))
      const color = getHeatColor(normalizedIntensity)
      const gradient = drawingContext.createRadialGradient(point.x, point.y, 0, point.x, point.y, radius)

      gradient.addColorStop(0, color)
      gradient.addColorStop(0.6, color)
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)')

      drawingContext.fillStyle = gradient
      drawingContext.fillRect(point.x - radius, point.y - radius, radius * 2, radius * 2)
    }
  }, [map, points])

  return null
}