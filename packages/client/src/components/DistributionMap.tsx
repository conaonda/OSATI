import { useEffect, useRef } from 'react';
import 'ol/ol.css';
import Map from 'ol/Map';
import View from 'ol/View';
import { Tile as TileLayer } from 'ol/layer';
import { OSM } from 'ol/source';
import HeatmapLayer from 'ol/layer/Heatmap';
import VectorSource from 'ol/source/Vector';
import GeoJSON from 'ol/format/GeoJSON';
import { fromLonLat } from 'ol/proj';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export function DistributionMap() {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<Map | null>(null);

  useEffect(() => {
    if (!mapRef.current) return;

    const vectorSource = new VectorSource({
      url: `${API_URL}/stats/distribution`,
      format: new GeoJSON()
    });

    const heatmapLayer = new HeatmapLayer({
      source: vectorSource,
      blur: 15,
      radius: 10,
      weight: () => 1 // Uniform weight for now
    });

    // Dark styled base map (CartoDB Dark Matter)
    const baseLayer = new TileLayer({
      source: new OSM({
        url: 'https://{a-c}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
        attributions: '© OpenStreetMap, © CartoDB'
      })
    });

    const map = new Map({
      target: mapRef.current,
      layers: [
        baseLayer,
        heatmapLayer
      ],
      view: new View({
        center: fromLonLat([0, 20]),
        zoom: 2
      }),
      controls: [] // Minimal controls
    });

    mapInstance.current = map;

    return () => {
      map.setTarget(undefined);
    };
  }, []);

  return <div ref={mapRef} style={{ width: '100%', height: '100%' }} />;
}
