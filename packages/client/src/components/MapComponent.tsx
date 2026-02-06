import { useEffect, useRef } from 'react';
import Map from 'ol/Map';
import View from 'ol/View';
import TileLayer from 'ol/layer/WebGLTile';
import GeoTIFF from 'ol/source/GeoTIFF';
import OSM from 'ol/source/OSM';
import { defaults as defaultControls } from 'ol/control';

interface MapProps {
  cogUrl: string | null;
  vizParams: {
    min: number;
    max: number;
    bands: number[]; // [R, G, B]
  };
}

export function MapComponent({ cogUrl, vizParams }: MapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<Map | null>(null);
  const layerRef = useRef<TileLayer | null>(null);

  useEffect(() => {
    if (!mapRef.current) return;

    const map = new Map({
      target: mapRef.current,
      layers: [
        new TileLayer({
          source: new OSM(),
        }),
      ],
      view: new View({
        center: [0, 0],
        zoom: 2,
      }),
      controls: defaultControls({ zoom: false, rotate: false, attribution: false }),
    });

    mapInstance.current = map;

    return () => map.setTarget(undefined);
  }, []);

  // Handle COG Layer updates
  useEffect(() => {
    if (!mapInstance.current || !cogUrl) return;

    // Remove existing COG layer
    if (layerRef.current) {
      mapInstance.current.removeLayer(layerRef.current);
    }

    console.log('Loading COG:', cogUrl);

    const source = new GeoTIFF({
      sources: [{ url: cogUrl }],
      normalize: false, // We handle normalization manually via style
    });

    const layer = new TileLayer({
      source: source,
    });

    layerRef.current = layer;
    mapInstance.current.addLayer(layer);

    // Zoom to extent
    source.getView().then((viewConfig) => {
      mapInstance.current?.getView().fit(viewConfig.extent!, { padding: [50, 50, 50, 50] });
    });

  }, [cogUrl]);

  // Handle Visualization Updates (Style)
  useEffect(() => {
    if (!layerRef.current) return;

    const { min, max, bands } = vizParams;

    // Helper to normalize a band value: (val - min) / (max - min)
    const normalize = (bandIndex: number) => [
      '/',
      ['-', ['band', bandIndex], min],
      ['-', max, min]
    ];

    const style = {
      color: [
        'array',
        normalize(bands[0]), // R
        normalize(bands[1]), // G
        normalize(bands[2]), // B
        1 // Alpha
      ],
    };

    layerRef.current.setStyle(style);
  }, [vizParams, cogUrl]); // Update style when params or url changes

  return <div ref={mapRef} style={{ width: '100%', height: '100%' }} />;
}
