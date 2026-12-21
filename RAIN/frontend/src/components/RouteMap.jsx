import { useEffect } from 'react';
import { CircleMarker, MapContainer, Polyline, TileLayer, Tooltip, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const DEFAULT_CENTER = [46.5547, 15.6459]; // Maribor

function FitBounds({ positions }) {
  const map = useMap();
  useEffect(() => {
    if (positions.length > 1) map.fitBounds(positions, { padding: [28, 28] });
    else if (positions.length === 1) map.setView(positions[0], 15);
  }, [map, positions]);
  return null;
}

export default function RouteMap({ route = [], height = 320, color = '#FF5A1F', interactive = true }) {
  const positions = route.filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lon)).map((p) => [p.lat, p.lon]);
  const start = positions[0];
  const end = positions[positions.length - 1];

  return (
    <div className="map" style={{ height }}>
      <MapContainer
        center={start || DEFAULT_CENTER}
        zoom={start ? 14 : 12}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={false}
        dragging={interactive}
        zoomControl={interactive}
        attributionControl
      >
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          maxZoom={19}
        />
        {positions.length > 1 && (
          <>
            <Polyline positions={positions} pathOptions={{ color, weight: 10, opacity: 0.18 }} />
            <Polyline positions={positions} pathOptions={{ color, weight: 4, opacity: 1, lineCap: 'round', lineJoin: 'round' }} />
          </>
        )}
        {start && (
          <CircleMarker center={start} radius={7} pathOptions={{ color: '#fff', weight: 3, fillColor: '#3DDC97', fillOpacity: 1 }}>
            <Tooltip direction="top">Začetek</Tooltip>
          </CircleMarker>
        )}
        {end && positions.length > 1 && (
          <CircleMarker center={end} radius={7} pathOptions={{ color: '#fff', weight: 3, fillColor: color, fillOpacity: 1 }}>
            <Tooltip direction="top">Cilj</Tooltip>
          </CircleMarker>
        )}
        <FitBounds positions={positions} />
      </MapContainer>
    </div>
  );
}
