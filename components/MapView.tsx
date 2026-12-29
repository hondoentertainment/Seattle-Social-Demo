import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import iconUrl from 'leaflet/dist/images/marker-icon.png';
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png';
import shadowUrl from 'leaflet/dist/images/marker-shadow.png';
import { Event } from '../types';
import { COPY } from '../copy';
import 'leaflet/dist/leaflet.css';

const MAP_STORAGE_KEY = 'seattle_social_map_view';

// Fix default marker icons in react-leaflet (webpack/vite)
const defaultIcon = L.icon({
  iconUrl,
  iconRetinaUrl,
  shadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});
L.Marker.prototype.options.icon = defaultIcon;

const SEATTLE_CENTER: [number, number] = [47.6062, -122.3321];
const DEFAULT_ZOOM = 12;

function loadMapState(): { center: [number, number]; zoom: number } {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(MAP_STORAGE_KEY) : null;
    if (raw) {
      const parsed = JSON.parse(raw) as { center?: [number, number]; zoom?: number };
      if (Array.isArray(parsed.center) && parsed.center.length === 2 && typeof parsed.zoom === 'number') {
        return { center: parsed.center, zoom: parsed.zoom };
      }
    }
  } catch (_) {}
  return { center: SEATTLE_CENTER, zoom: DEFAULT_ZOOM };
}

function saveMapState(center: [number, number], zoom: number) {
  try {
    localStorage.setItem(MAP_STORAGE_KEY, JSON.stringify({ center, zoom }));
  } catch (_) {}
}

function MapStatePersist({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    const onMoveEnd = () => {
      const c = map.getCenter();
      saveMapState([c.lat, c.lng], map.getZoom());
    };
    map.on('moveend', onMoveEnd);
    return () => {
      map.off('moveend', onMoveEnd);
    };
  }, [map]);
  return null;
}

/** Listings are placed by neighborhood, so fan them out a little or they hide each other. */
function spread(event: Event, i: number): [number, number] {
  const angle = i * 2.4;
  const radius = 0.0012 * Math.sqrt(i + 1);
  return [event.coordinates.lat + radius * Math.sin(angle), event.coordinates.lng + radius * Math.cos(angle)];
}

interface MapViewProps {
  events: Event[];
  onClose: () => void;
  onSelectEvent: (event: Event) => void;
}

const MapView: React.FC<MapViewProps> = ({ events, onClose, onSelectEvent }) => {
  const [initial] = useState(loadMapState);

  return (
    <div className="fixed inset-0 z-[90] flex flex-col bg-slate-950">
      <div className="flex items-center justify-between p-4 bg-slate-900/95 backdrop-blur border-b border-slate-800 shrink-0">
        <div>
          <h2 className="text-xl font-black text-white">{COPY.mapTitle}</h2>
          <p className="text-xs text-slate-400">{COPY.mapNote}</p>
        </div>
        <button
          onClick={onClose}
          className="w-10 h-10 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center hover:bg-slate-700 hover:text-white transition-colors"
          aria-label="Close map"
        >
          <i className="fas fa-times"></i>
        </button>
      </div>
      <div className="flex-1 min-h-0 relative">
        <MapContainer
          center={initial.center}
          zoom={initial.zoom}
          className="w-full h-full"
          scrollWheelZoom={true}
        >
          <MapStatePersist center={initial.center} zoom={initial.zoom} />
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {events.filter((event) => event.neighborhood !== 'Elsewhere in Seattle').map((event, i) => (
            <Marker
              key={event.id}
              position={spread(event, i)}
            >
              <Popup>
                <div className="min-w-[200px]">
                  <h3 className="font-bold text-slate-900 mb-1">{event.title}</h3>
                  <p className="text-xs text-slate-600 mb-2">{event.venue} · {event.neighborhood}</p>
                  <button
                    onClick={() => onSelectEvent(event)}
                    className="w-full py-2 px-3 bg-cyan-500 text-white text-sm font-bold rounded-lg hover:bg-cyan-600 transition-colors"
                  >
                    {COPY.mapViewDetails}
                  </button>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
};

export default MapView;
