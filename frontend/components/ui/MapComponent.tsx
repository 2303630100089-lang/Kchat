'use client'

import { MapContainer, TileLayer } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useState } from 'react'

interface MapProps {
  center?: { lat: number; lng: number }
  zoom?: number
  className?: string
}

export default function MapComponent({ 
  center = { lat: 28.6139, lng: 77.2090 }, // Default to New Delhi
  zoom = 12,
  className = "h-full w-full rounded-2xl overflow-hidden"
}: MapProps) {
  const [mounted, setMounted] = useState(false)
  const [mapId] = useState(() => `map-${Math.random().toString(36).substr(2, 9)}`)
  const position: [number, number] = [center.lat, center.lng];

  useEffect(() => {
    setMounted(true);
    return () => {
        setMounted(false);
    }
  }, [])

  if (!mounted) {
    return (
      <div className={className}>
        <div className="h-full w-full bg-gray-200 dark:bg-gray-700 animate-pulse rounded-2xl" />
      </div>
    );
  }

  return (
    <div className={className} id={mapId}>
      <MapContainer 
          key={mapId}
          center={position} 
          zoom={zoom} 
          style={{ height: '100%', width: '100%' }} 
          zoomControl={false}
      >
          <TileLayer
              url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          />
      </MapContainer>
    </div>
  )
}

