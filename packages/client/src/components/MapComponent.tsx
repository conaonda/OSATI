import { useEffect, useRef, useState } from 'react';
import Map from 'ol/Map';
import View from 'ol/View';
import TileLayer from 'ol/layer/WebGLTile';
import OLTileLayer from 'ol/layer/Tile'; // Standard TileLayer for Debug
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import Cluster from 'ol/source/Cluster';
import GeoTIFF from 'ol/source/GeoTIFF';
import OSM from 'ol/source/OSM';
import XYZ from 'ol/source/XYZ';
import TileDebug from 'ol/source/TileDebug'; // Debug Source
import GeoJSON from 'ol/format/GeoJSON';
import { Circle as CircleStyle, Fill, Stroke, Style, Text } from 'ol/style';
import { defaults as defaultControls } from 'ol/control';
import { DrawControl } from './DrawControl';
import { BasemapSelector, BasemapType } from './BasemapSelector';
import { Pencil, Eraser, Bug } from 'lucide-react'; // Added Bug icon
import { useTranslation } from 'react-i18next';
import proj4 from 'proj4';
import { register } from 'ol/proj/proj4';
import { transformExtent } from 'ol/proj';
import { setEPSGLookup } from 'ol/proj/proj4';

// Register proj4 with OpenLayers
register(proj4);

// EPSG Lookup function using epsg.io (No API Key needed)
setEPSGLookup(async (code): Promise<string> => {
  try {
    const response = await fetch(`https://epsg.io/${code}.proj4`);
    if (!response.ok) throw new Error(`Failed to fetch projection definition for ${code}`);
    const proj4def = await response.text();
    // Register definition via proj4
    proj4.defs(`EPSG:${code}`, proj4def);
    register(proj4); // Update OpenLayers registry
    return `EPSG:${code}`;
  } catch (e) {
    console.error('EPSG Lookup failed:', e);
    return `EPSG:${code}`; // Return the code anyway to avoid null
  }
});

interface MapProps {
  cogUrl: string | null;
  vizParams: {
    min: number;
    max: number;
    bands: number[]; // [R, G, B]
  };
  onSelectImage?: (url: string) => void;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export function MapComponent({ cogUrl, vizParams, onSelectImage }: MapProps) {
  const { t } = useTranslation();
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<Map | null>(null);
  const layerRef = useRef<TileLayer | null>(null);
  const debugLayerRef = useRef<OLTileLayer<TileDebug> | null>(null);
  const baseLayerRef = useRef<TileLayer | null>(null);
  const vectorSourceRef = useRef<VectorSource | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [showDebug, setShowDebug] = useState(false);
  const [basemap, setBasemap] = useState<BasemapType>(() => {
    const saved = localStorage.getItem('osati_basemap');
    if (saved === 'osm' || saved === 'carto-dark' || saved === 'carto-light' || saved === 'terrain') {
      return saved as BasemapType;
    }
    return 'osm';
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Initialize Map
  useEffect(() => {
    if (!mapRef.current) return;

    // Vector Source for Footprints
    const vectorSource = new VectorSource();
    vectorSourceRef.current = vectorSource;

    // Cluster Source
    const clusterSource = new Cluster({
      distance: 40,
      source: vectorSource,
    });

    // Cluster Layer (Low Zoom)
    const clusterLayer = new VectorLayer({
      source: clusterSource,
      style: (feature) => {
        const size = feature.get('features').length;
        return new Style({
          image: new CircleStyle({
            radius: 10 + Math.min(size, 20),
            stroke: new Stroke({ color: '#fff' }),
            fill: new Fill({ color: '#3b82f6' }),
          }),
          text: new Text({
            text: size.toString(),
            fill: new Fill({ color: '#fff' }),
            font: '12px sans-serif',
          }),
        });
      },
      // Only visible when zoomed out
      maxZoom: 10,
    });

    // Footprint Layer (High Zoom)
    const footprintLayer = new VectorLayer({
      source: vectorSource,
      style: new Style({
        stroke: new Stroke({
          color: '#3b82f6',
          width: 2,
        }),
        fill: new Fill({
          color: 'rgba(59, 130, 246, 0.1)',
        }),
      }),
      // Only visible when zoomed in
      minZoom: 10,
    });

    // Base Layer
    const baseLayer = new TileLayer({ source: new OSM() });
    baseLayerRef.current = baseLayer;

    const map = new Map({
      target: mapRef.current,
      layers: [
        baseLayer,
        clusterLayer,
        footprintLayer
      ],
      view: new View({
        center: [0, 0],
        zoom: 2,
      }),
      controls: defaultControls({ zoom: false, rotate: false, attribution: false }),
    });

    mapInstance.current = map;

    // Click Interaction
    map.on('click', (e) => {
      const feature = map.forEachFeatureAtPixel(e.pixel, (feat) => feat);
      
      if (feature) {
        // Check if it's a cluster
        const features = feature.get('features');
        if (features && features.length > 1) {
          // It's a cluster, zoom in
          const geometry = feature.getGeometry();
          if (geometry && 'getCoordinates' in geometry) {
             map.getView().animate({
               center: (geometry as any).getCoordinates(),
               zoom: (map.getView().getZoom() || 0) + 2,
               duration: 500
             });
          }
          return;
        }

        // It's a single feature (footprint or single cluster item)
        const actualFeature = features ? features[0] : feature;
        const url = actualFeature.get('imageUrl');
        if (url && onSelectImage) {
          onSelectImage(url);
        }
      }
    });

    return () => map.setTarget(undefined);
  }, []);

  // Fetch Footprints
  useEffect(() => {
    const fetchFootprints = async () => {
      try {
        const res = await fetch(`${API_URL}/images?limit=100`);
        const data = await res.json();
        
        if (!vectorSourceRef.current) return;
        vectorSourceRef.current.clear();

        const features = data
          .filter((img: any) => img.metadata && JSON.parse(img.metadata).geometry)
          .map((img: any) => {
            const metadata = JSON.parse(img.metadata);
            const feature = new GeoJSON().readFeature(metadata.geometry, {
              featureProjection: 'EPSG:3857', // Project to Web Mercator
              dataProjection: 'EPSG:4326'   // Input is WGS84
            });
            feature.set('imageUrl', img.url);
            feature.set('title', img.title);
            return feature;
          });

        console.log(`Loaded ${features.length} footprints from ${data.length} records.`);

        if (features.length > 0) {
          vectorSourceRef.current.addFeatures(features);
        }
      } catch (e) {
        console.error('Failed to load footprints', e);
      }
    };

    fetchFootprints();
  }, []);

    // Handle COG Layer updates (Overlay)
  useEffect(() => {
    if (!mapInstance.current || !cogUrl) {
        if (layerRef.current && mapInstance.current) {
            mapInstance.current.removeLayer(layerRef.current);
            layerRef.current = null;
        }
        return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    // Remove existing COG layer
    if (layerRef.current) {
      mapInstance.current.removeLayer(layerRef.current);
    }

    const source = new GeoTIFF({
      sources: [{ 
        url: cogUrl,
      }],
      // Use internal worker if available in this OL version
      // In some OL versions, this is automatic if geotiff.js is present
    });

    // V08-PERF-03: Pre-decode metadata in worker to avoid UI lag
    const worker = new Worker(new URL('../workers/cog-decoder.worker.ts', import.meta.url), { type: 'module' });
    worker.postMessage({ url: cogUrl });
    worker.onmessage = (e) => {
      if (e.data.error) {
        console.warn('Worker pre-decode failed:', e.data.error);
      } else {
        console.log('Worker pre-decoded image size:', e.data.width, 'x', e.data.height);
      }
      worker.terminate();
    };


    // Debugging: Monitor source state
    source.on('change', () => {
      const state = source.getState();
      if (state === 'error') {
        console.error('GeoTIFF Load Error for URL:', cogUrl);
        setIsLoading(false);
        setErrorMsg(t('failed_load_image'));
      } else if (state === 'ready') {
        console.log('GeoTIFF Loaded Successfully:', cogUrl);
        setIsLoading(false);
      }
    });

    const layer = new TileLayer({
      source: source,
      zIndex: 100 // Ensure COG is on top of footprints
    });

    layerRef.current = layer;
    mapInstance.current.addLayer(layer);

    // Zoom to extent - transform from source CRS to map CRS
    source.getView().then((viewConfig) => {
      if (!mapInstance.current || !viewConfig.extent) return;
      
      // viewConfig contains the extent in the source's native CRS (e.g., UTM)
      // and the projection info. We need to transform to map's CRS (EPSG:3857)
      const sourceProjection = viewConfig.projection;
      const mapProjection = mapInstance.current.getView().getProjection();
      
      let extentToFit = viewConfig.extent;
      
      // Transform extent if projections differ
      if (sourceProjection && sourceProjection !== mapProjection.getCode()) {
        try {
          extentToFit = transformExtent(
            viewConfig.extent,
            sourceProjection,
            mapProjection
          );
          console.log(`Transformed extent from ${sourceProjection} to ${mapProjection.getCode()}`);
        } catch (e) {
          console.warn('Failed to transform extent, using original:', e);
        }
      }
      
      mapInstance.current.getView().fit(extentToFit, { 
        padding: [50, 50, 50, 50],
        duration: 500
      });
    }).catch(e => {
       console.error("Failed to get view extent:", e);
       setIsLoading(false);
    });

  }, [cogUrl]);

  // Handle Debug Layer
  useEffect(() => {
    if (!mapInstance.current) return;

    if (showDebug) {
      if (!debugLayerRef.current) {
        debugLayerRef.current = new OLTileLayer({
          source: new TileDebug(),
          zIndex: 200 // Topmost
        });
        mapInstance.current.addLayer(debugLayerRef.current);
      }
    } else {
      if (debugLayerRef.current) {
        mapInstance.current.removeLayer(debugLayerRef.current);
        debugLayerRef.current = null;
      }
    }
  }, [showDebug]);

  // Handle Basemap Changes
  useEffect(() => {
    localStorage.setItem('osati_basemap', basemap);
    
    if (!baseLayerRef.current) return;
    
    let source;
    switch (basemap) {
      case 'osm':
        source = new OSM();
        break;
      case 'carto-dark':
        source = new XYZ({
          url: 'https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
          attributions: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        });
        break;
      case 'carto-light':
        source = new XYZ({
          url: 'https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png',
          attributions: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        });
        break;
      case 'terrain':
        source = new XYZ({
          url: 'https://a.tile.opentopomap.org/{z}/{x}/{y}.png',
          attributions: 'Map data: &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, <a href="http://viewfinderpanoramas.org">SRTM</a> | Map style: &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC-BY-SA</a>)'
        });
        break;
      default:
        source = new OSM();
    }
    
    baseLayerRef.current.setSource(source);
  }, [basemap]);

  // Handle Visualization Updates
  useEffect(() => {
    if (!layerRef.current) return;
    const { bands } = vizParams;
    
    // normalize: true 사용 시, OpenLayers가 자동으로 0-1 범위로 정규화함
    // alpha 채널: 모든 밴드가 0이면 투명 처리 (nodata 영역)
    const style = {
      color: [
        'case',
        // 조건: 모든 밴드의 합이 0보다 큼 (유효 데이터)
        ['>', ['+', ['band', bands[0]], ['band', bands[1]], ['band', bands[2]]], 0],
        // true일 때: RGB 표시
        ['array', ['band', bands[0]], ['band', bands[1]], ['band', bands[2]], 1],
        // false일 때: 투명
        ['array', 0, 0, 0, 0]
      ],
    };
    layerRef.current.setStyle(style);
  }, [vizParams, cogUrl]);

  return (
    <div className="relative w-full h-full">
      <div ref={mapRef} style={{ width: '100%', height: '100%' }} />
      <div className="absolute top-4 right-4 z-50 flex gap-2">
        <BasemapSelector currentBasemap={basemap} onBasemapChange={setBasemap} />
        <div className="bg-black/50 p-2 rounded backdrop-blur-sm border border-white/20">
          <button
            onClick={() => setShowDebug(!showDebug)}
            className={`p-2 rounded ${showDebug ? 'bg-green-600 text-white' : 'bg-gray-800 text-gray-300'} hover:bg-green-500`}
            title={t('toggle_tile_debug')}
          >
            <Bug size={20} />
          </button>
        </div>
        <div className="bg-black/50 p-2 rounded backdrop-blur-sm border border-white/20">
          <button
            onClick={() => setDrawing(!drawing)}
            className={`p-2 rounded ${drawing ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-300'} hover:bg-blue-500`}
            title={drawing ? t('stop_drawing') : t('draw_aoi')}
          >
            {drawing ? <Eraser size={20} /> : <Pencil size={20} />}
          </button>
        </div>
      </div>
      <DrawControl 
        map={mapInstance.current} 
        active={drawing} 
        onDrawEnd={(geom) => {
          console.log('AOI Drawn:', geom);
          setDrawing(false);
        }} 
      />
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-50 pointer-events-none">
          <div className="text-white bg-gray-900 px-4 py-2 rounded shadow-lg border border-gray-700">
            {t('loading_satellite_image')}
          </div>
        </div>
      )}
      {errorMsg && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 bg-red-900/90 text-white px-4 py-2 rounded shadow-lg border border-red-500 z-50">
          {t('error')}: {errorMsg}
        </div>
      )}
    </div>
  );
}
