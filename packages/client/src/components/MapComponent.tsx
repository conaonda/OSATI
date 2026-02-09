import { useEffect, useRef, useState } from 'react';
import CogDecoderWorker from '../workers/cog-decoder.worker?worker';
import Map from 'ol/Map';
import View from 'ol/View';
import TileLayer from 'ol/layer/WebGLTile';
import OLTileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import Cluster from 'ol/source/Cluster';
import GeoTIFF from 'ol/source/GeoTIFF';
import OSM from 'ol/source/OSM';
import XYZ from 'ol/source/XYZ';
import Point from 'ol/geom/Point';
import GeoJSON from 'ol/format/GeoJSON';
import { Circle as CircleStyle, Fill, Stroke, Style, Text } from 'ol/style';
import { defaults as defaultControls } from 'ol/control';
import { DrawControl } from './DrawControl';
import { BasemapSelector, BasemapType } from './BasemapSelector';
import { Pencil, Eraser, Bug } from 'lucide-react'; // Added Bug icon
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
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
  onSelectImage?: (url: string, id: number) => void;
  analysisMode?: 'none' | 'ndvi' | 'swipe' | 'difference';
  cogUrlCompare?: string | null;
  onRefreshAnnotations?: () => void;
  annotationRefreshKey?: number;
  opacity?: number;
  onAoiDrawn?: (bbox: string) => void; // AOI 그리기 완료 시 bbox 전달
  clearAoi?: boolean; // true일 때 지도에서 그려진 AOI 삭제
  onClearAoiComplete?: () => void; // AOI 삭제 완료 콜백
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export function MapComponent({ 
  cogUrl, 
  vizParams, 
  onSelectImage, 
  analysisMode = 'none', 
  cogUrlCompare,
  onRefreshAnnotations,
  annotationRefreshKey = 0,
  opacity = 1,
  onAoiDrawn,
  clearAoi,
  onClearAoiComplete
}: MapProps) {
  const { t } = useTranslation();
  const { token } = useAuth();
  const mapRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<Map | null>(null);
  const mapInstance = useRef<Map | null>(null);
  const layerRef = useRef<TileLayer | null>(null);
  const compareLayerRef = useRef<TileLayer | null>(null);
  const baseLayerRef = useRef<OLTileLayer<OSM | XYZ> | null>(null);
  const vectorSourceRef = useRef<VectorSource | null>(null);
  const annotationsSourceRef = useRef<VectorSource | null>(null);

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
  const [swipePosition, setSwipePosition] = useState(0.5);
  const [prevCogUrl, setPrevCogUrl] = useState<string | null>(null);

  if (cogUrl !== prevCogUrl) {
    setPrevCogUrl(cogUrl);
    if (cogUrl) {
      setIsLoading(true);
      setErrorMsg(null);
    }
  }

  const swipeRef = useRef(swipePosition);
  useEffect(() => {
    swipeRef.current = swipePosition;
  }, [swipePosition]);


  // Initialize Map
  useEffect(() => {
    if (!mapRef.current) return;

    // Vector Source for Footprints
    const vectorSource = new VectorSource();
    vectorSourceRef.current = vectorSource;

    // Cluster Source - with centroid support for non-Point geometries
    const clusterSource = new Cluster({
      distance: 40,
      source: vectorSource,
      geometryFunction: (feature) => {
        const geometry = feature.getGeometry();
        if (geometry?.getType() === 'Point') {
          return geometry as any;
        } else if (geometry) {
          // Use centroid or first coordinate for polygons/lines
          const extent = geometry.getExtent();
          return new Point([(extent[0] + extent[2]) / 2, (extent[1] + extent[3]) / 2]);
        }
        return null;
      }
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

    // Annotations Layer
    const annotationsSource = new VectorSource();
    annotationsSourceRef.current = annotationsSource;
    const annotationsLayer = new VectorLayer({
      source: annotationsSource,
      style: (feature) => {
        const label = feature.get('label') || '';
        return new Style({
          stroke: new Stroke({
            color: feature.get('color') || '#ffcc33',
            width: 2,
          }),
          fill: new Fill({
            color: 'rgba(255, 204, 51, 0.2)',
          }),
          text: new Text({
            text: label,
            font: 'bold 14px sans-serif',
            fill: new Fill({ color: '#fff' }),
            stroke: new Stroke({ color: '#000', width: 3 }),
            overflow: true,
            offsetY: -10,
          }),
          image: new CircleStyle({
            radius: 5,
            fill: new Fill({ color: feature.get('color') || '#ffcc33' }),
            stroke: new Stroke({ color: '#fff', width: 1 }),
          }),
        });
      },
      zIndex: 200,
    });

    // Helper to get initial source
    const getInitialSource = () => {
      const saved = localStorage.getItem('osati_basemap');
      switch (saved) {
        case 'carto-dark':
          return new XYZ({
            url: 'https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
            attributions: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          });
        case 'carto-light':
          return new XYZ({
            url: 'https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png',
            attributions: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          });
        case 'terrain':
          return new XYZ({
            url: 'https://a.tile.opentopomap.org/{z}/{x}/{y}.png',
            attributions: 'Map data: &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, <a href="http://viewfinderpanoramas.org">SRTM</a> | Map style: &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC-BY-SA</a>)'
          });
        default:
          return new OSM();
      }
    };

    // Base Layer - use standard TileLayer for stability with OSM/XYZ
    const baseLayer = new OLTileLayer({ source: getInitialSource() });
    baseLayerRef.current = baseLayer;

    const map = new Map({
      target: mapRef.current,
      layers: [
        baseLayer,
        clusterLayer,
        footprintLayer,
        annotationsLayer
      ],
      view: new View({

        center: [0, 0],
        zoom: 2,
      }),
      controls: defaultControls({ zoom: false, rotate: false, attribution: false }),
    });

    mapInstance.current = map;
    setMap(map);

    return () => map.setTarget(undefined);
  }, []); // Only once

  // Update click listener when onSelectImage changes
  useEffect(() => {
    if (!map) return;
    
    const clickListener = (e: any) => {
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
        const id = actualFeature.get('id');
        if (url && onSelectImage) {
          onSelectImage(url, id);
        }
      }
    };

    map.on('click', clickListener);
    return () => map.un('click', clickListener);
  }, [map, onSelectImage]);

  // Fetch Footprints
  useEffect(() => {
    const fetchFootprints = async () => {
      try {
        const res = await fetch(`${API_URL}/images?limit=100`);
        const data = await res.json();
        
        if (!vectorSourceRef.current) return;
        vectorSourceRef.current.clear();

        const features = data
          .filter((img: any) => {
            if (!img.metadata) return false;
            try {
              const meta = typeof img.metadata === 'string' ? JSON.parse(img.metadata) : img.metadata;
              return !!meta.geometry;
            } catch {
              return false;
            }
          })
          .map((img: any) => {
            const metadata = typeof img.metadata === 'string' ? JSON.parse(img.metadata) : img.metadata;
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

  // Fetch Annotations
  useEffect(() => {
    if (!token || !annotationsSourceRef.current) return;

    const fetchAnnotations = async () => {
      try {
        const res = await fetch(`${API_URL}/annotations`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const data = await res.json();
        
        if (!annotationsSourceRef.current) return;
        annotationsSourceRef.current.clear();

        const features = data.map((ann: any) => {
          const feature = new GeoJSON().readFeature(ann.geometry, {
            featureProjection: 'EPSG:3857',
            dataProjection: 'EPSG:4326'
          });
          feature.setProperties({
            ...ann.properties,
            id: ann.id
          });
          return feature;
        });

        if (features.length > 0) {
          annotationsSourceRef.current.addFeatures(features);
        }
      } catch (e) {
        console.error('Failed to load annotations', e);
      }
    };

    fetchAnnotations();
  }, [token, annotationRefreshKey]);

  // Handle Basemap Changes
  useEffect(() => {
    if (!mapInstance.current || !baseLayerRef.current) return;
    
    localStorage.setItem('osati_basemap', basemap);
    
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
    mapInstance.current?.render(); // Ensure the map redraws with the new source
  }, [basemap]);


  // Handle COG Layer updates (Overlay)

  useEffect(() => {
    if (!mapInstance.current || !cogUrl) {
        if (layerRef.current && mapInstance.current) {
            mapInstance.current.removeLayer(layerRef.current);
            layerRef.current = null;
        }
        return;
    }

    // Remove existing COG layer
    if (layerRef.current) {
      mapInstance.current.removeLayer(layerRef.current);
    }

    // Determine sources based on analysis mode
    const sources = [{ url: cogUrl }];
    if (analysisMode === 'difference' && cogUrlCompare) {
      sources.push({ url: cogUrlCompare });
    }

    const source = new GeoTIFF({
      sources: sources as any,
      normalize: true
    });

    // Handle loading state
    const handleSourceChange = () => {
      const state = source.getState();
      if (state === 'ready' || state === 'error') {
        setIsLoading(false);
        if (state === 'error') {
          setErrorMsg(t('failed_load_image'));
        }
      }
    };
    source.on('change', handleSourceChange);

    // V08-PERF-03: Pre-decode metadata in worker to avoid UI lag
    const worker = new CogDecoderWorker();
    worker.postMessage({ url: cogUrl });
    worker.onmessage = (e) => {
      if (e.data.error) {
        console.warn('Worker pre-decode failed:', e.data.error);
      } else {
        console.log('Worker pre-decoded image size:', e.data.width, 'x', e.data.height);
      }
      worker.terminate();
    };

    const layer = new TileLayer({
      source: source,
      zIndex: 100
    });

    layerRef.current = layer;
    layer.setOpacity(opacity);
    mapInstance.current.addLayer(layer);

    // Zoom to extent
    source.getView().then((viewConfig) => {
      setIsLoading(false);
      if (!mapInstance.current || !viewConfig.extent) return;
      const sourceProjection = viewConfig.projection;
      const mapProjection = mapInstance.current.getView().getProjection();
      let extentToFit = viewConfig.extent;
      if (sourceProjection && sourceProjection !== mapProjection.getCode()) {
        try {
          extentToFit = transformExtent(viewConfig.extent, sourceProjection, mapProjection);
        } catch (e) {
          console.warn('Failed to transform extent', e);
        }
      }
      mapInstance.current.getView().fit(extentToFit, { padding: [50, 50, 50, 50], duration: 500 });
    }).catch(err => {
      console.error('Failed to get view config:', err);
      setIsLoading(false);
    });

    return () => {
      source.un('change', handleSourceChange);
    };

  }, [cogUrl, t, analysisMode, cogUrlCompare]); // Removed opacity

  // Update Opacity
  useEffect(() => {
    if (layerRef.current) {
      layerRef.current.setOpacity(opacity);
    }
    if (compareLayerRef.current) {
        compareLayerRef.current.setOpacity(opacity);
    }
  }, [opacity]);


  // Handle Comparison Layer (Swipe)
  useEffect(() => {
    if (!mapInstance.current || analysisMode !== 'swipe' || !cogUrlCompare) {
      if (compareLayerRef.current && mapInstance.current) {
        mapInstance.current.removeLayer(compareLayerRef.current);
        compareLayerRef.current = null;
      }
      return;
    }

    const source = new GeoTIFF({
      sources: [{ url: cogUrlCompare }],
      normalize: true
    });

    const layer = new TileLayer({
      source: source,
      zIndex: 101 // Slightly above main COG
    });

    compareLayerRef.current = layer;
    mapInstance.current.addLayer(layer);

  }, [cogUrlCompare, analysisMode]);

  // Handle Swipe Interaction (Visual clipping)
  useEffect(() => {
    if (!mapInstance.current || !layerRef.current || analysisMode !== 'swipe' || !compareLayerRef.current) {
        return;
    }

    const layer = layerRef.current;
    const compareLayer = compareLayerRef.current;

    const onPrerender = (event: any) => {
        const gl = event.context;
        gl.enable(gl.SCISSOR_TEST);
        
        // OpenLayers WebGL renderer internal canvas
        const canvas = event.target.getRenderer().getCanvas();
        const width = canvas.width;
        const height = canvas.height;
        
        // Convert normalized position to pixel
        const pixelPosition = swipeRef.current * width;
        
        // Left side for main layer
        gl.scissor(0, 0, pixelPosition, height);
    };

    const onComparePrerender = (event: any) => {
        const gl = event.context;
        gl.enable(gl.SCISSOR_TEST);
        
        const canvas = event.target.getRenderer().getCanvas();
        const width = canvas.width;
        const height = canvas.height;
        
        const pixelPosition = swipeRef.current * width;
        
        // Right side for comparison layer
        gl.scissor(pixelPosition, 0, width - pixelPosition, height);
    };

    const onPostrender = (event: any) => {
        const gl = event.context;
        gl.disable(gl.SCISSOR_TEST);
    };

    layer.on('prerender', onPrerender);
    layer.on('postrender', onPostrender);
    compareLayer.on('prerender', onComparePrerender);
    compareLayer.on('postrender', onPostrender);

    mapInstance.current.render();

    return () => {
        layer.un('prerender', onPrerender);
        layer.un('postrender', onPostrender);
        compareLayer.un('prerender', onComparePrerender);
        compareLayer.un('postrender', onPostrender);
    };

  }, [analysisMode, cogUrl, cogUrlCompare]);

  // Handle Visualization / Analysis Style Updates
  useEffect(() => {
    if (!layerRef.current) return;

    let style;
    if (analysisMode === 'ndvi') {
      // NDVI = (NIR - Red) / (NIR + Red)
      // Standard 4-band COG (R, G, B, NIR)
      // Red=1, NIR=4
      style = {
        color: [
          'interpolate',
          ['linear'],
          ['/', 
            ['-', ['band', 4], ['band', 1]], 
            ['+', ['band', 4], ['band', 1]]
          ],
          -1, [0, 0, 255, 1],    // Blue
          0, [0, 255, 255, 1],   // Cyan
          0.3, [255, 255, 0, 1], // Yellow
          1, [0, 255, 0, 1]      // Green
        ]
      };
    } else if (analysisMode === 'difference' && cogUrlCompare) {
      // Difference Analysis: Img2 - Img1
      // Assuming both are 4-band: Img1(1-4), Img2(5-8)
      // We'll compare NIR bands (4 and 8)
      style = {
        color: [
          'interpolate',
          ['linear'],
          ['-', ['band', 8], ['band', 4]],
          -0.5, [255, 0, 0, 1],   // Sharp decrease: Red
          0, [255, 255, 255, 0],  // No change: Transparent
          0.5, [0, 255, 0, 1]     // Sharp increase: Green
        ]
      };
    } else {
      const { bands } = vizParams;
      style = {
        color: [
          'case',
          ['>', ['+', ['band', bands[0]], ['band', bands[1]], ['band', bands[2]]], 0],
          ['array', ['band', bands[0]], ['band', bands[1]], ['band', bands[2]], 1],
          ['array', 0, 0, 0, 0]
        ],
      };
    }
    
    layerRef.current.setStyle(style);
  }, [vizParams, cogUrl, analysisMode, cogUrlCompare]);


  return (
    <div className="relative w-full h-full">
      <div ref={mapRef} style={{ width: '100%', height: '100%' }} />
      
      {/* Swipe Control Overlay */}
      {analysisMode === 'swipe' && cogUrlCompare && (
        <div 
          className="absolute inset-0 pointer-events-none z-40"
          onMouseMove={(e) => {
            if (e.buttons === 1) {
              const rect = e.currentTarget.getBoundingClientRect();
              const pos = (e.clientX - rect.left) / rect.width;
              setSwipePosition(pos);
              mapInstance.current?.render();
            }
          }}
        >
            <div 
                className="absolute top-0 bottom-0 w-1 bg-white shadow-[0_0_10px_rgba(0,0,0,0.5)] cursor-col-resize pointer-events-auto flex items-center justify-center group"
                style={{ left: `${swipePosition * 100}%` }}
                onMouseDown={(e) => e.stopPropagation()}
            >
                <div className="w-8 h-8 rounded-full bg-white border-2 border-blue-500 flex items-center justify-center shadow-lg transform -translate-x-0">
                    <div className="flex gap-1">
                        <div className="w-0.5 h-3 bg-blue-500 rounded-full" />
                        <div className="w-0.5 h-3 bg-blue-500 rounded-full" />
                    </div>
                </div>
                
                {/* Tooltip */}
                <div className="absolute top-1/2 -translate-y-1/2 left-10 bg-black/80 px-2 py-1 rounded text-[10px] text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                    Drag to Compare
                </div>
            </div>
        </div>
      )}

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
        map={map} 
        active={drawing} 
        onDrawEnd={(geom) => {
          console.log('AOI Drawn:', geom);
          setDrawing(false);
          // geometry에서 extent(bbox)를 추출하여 상위로 전달
          if (onAoiDrawn && geom) {
            const extent = geom.getExtent();
            // EPSG:3857 -> EPSG:4326 변환 (WGS84)
            const extent4326 = transformExtent(extent, 'EPSG:3857', 'EPSG:4326');
            // bbox 형식: minLon,minLat,maxLon,maxLat
            const bbox = `${extent4326[0].toFixed(6)},${extent4326[1].toFixed(6)},${extent4326[2].toFixed(6)},${extent4326[3].toFixed(6)}`;
            onAoiDrawn(bbox);
          }
        }} 
        onSaveSuccess={onRefreshAnnotations}
        clearFeatures={clearAoi}
        onClearComplete={onClearAoiComplete}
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
