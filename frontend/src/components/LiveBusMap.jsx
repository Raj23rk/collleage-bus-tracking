import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';

const busIcon = L.divIcon({
  className: 'custom-bus-marker',
  html: `<div style="background:#2563eb;color:white;border:3px solid white;border-radius:9999px;width:36px;height:36px;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 10px rgba(0,0,0,0.3);font-weight:700;font-size:13px;">🚌</div>`,
  iconSize: [36, 36],
  iconAnchor: [18, 18],
});

const stopIcon = L.divIcon({
  className: 'custom-stop-marker',
  html: `<div style="background:#0f172a;color:white;border:2px solid white;border-radius:9999px;width:18px;height:18px;box-shadow:0 2px 6px rgba(0,0,0,0.25);"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

function Recenter({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center && center[0] && center[1]) {
      map.setView(center, map.getZoom(), { animate: true });
    }
  }, [center, map]);
  return null;
}

export default function LiveBusMap({ buses = [], stops = [], height = '420px', center = null }) {
  const firstBusWithLoc = buses.find((b) => b.latestLocation?.lat && b.latestLocation?.lng);
  const defaultCenter = center
    ? center
    : firstBusWithLoc
    ? [firstBusWithLoc.latestLocation.lat, firstBusWithLoc.latestLocation.lng]
    : stops.length > 0 && stops[0].location?.coordinates
    ? [stops[0].location.coordinates[1], stops[0].location.coordinates[0]]
    : [12.9716, 80.15];

  const polylinePoints = stops
    .filter((s) => s.location?.coordinates?.length === 2)
    .map((s) => [s.location.coordinates[1], s.location.coordinates[0]]);

  return (
    <div style={{ height }} className="w-full rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
      <MapContainer center={defaultCenter} zoom={13} scrollWheelZoom={true}>
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {center && <Recenter center={center} />}

        {polylinePoints.length > 1 && (
          <Polyline positions={polylinePoints} color="#2563eb" weight={4} opacity={0.7} dashArray="6 6" />
        )}

        {stops.map((stop) => {
          if (!stop.location?.coordinates) return null;
          const [lng, lat] = stop.location.coordinates;
          return (
            <Marker key={stop._id} position={[lat, lng]} icon={stopIcon}>
              <Popup>
                <div className="text-xs">
                  <div className="font-bold">{stop.stopName}</div>
                  <div className="text-slate-500">Stop #{stop.sequence}</div>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {buses.map((bus) => {
          if (!bus.latestLocation?.lat || !bus.latestLocation?.lng) return null;
          return (
            <Marker
              key={bus._id}
              position={[bus.latestLocation.lat, bus.latestLocation.lng]}
              icon={busIcon}
            >
              <Popup>
                <div className="text-xs space-y-1">
                  <div className="font-bold text-blue-700">{bus.busNumber}</div>
                  <div>Reg: {bus.registrationNumber}</div>
                  <div>Speed: {bus.latestLocation.speed || 0} km/h</div>
                  <div>
                    Trip: {bus.activeTripId ? '🟢 Active' : '⚪ Idle'}
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
