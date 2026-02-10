import { useEffect, useRef, useState, useCallback } from 'react';
import CogDecoderWorker from '../workers/cog-decoder.worker?worker';
import Map from 'ol/Map';
import View from 'ol/View';
import WebGLTileLayer from 'ol/layer/WebGLTile';
import TileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import Cluster from 'ol/source/Cluster';
import GeoTIFF from 'ol/source/GeoTIFF';
import DataTile from 'ol/source/DataTile';
import TileGrid from 'ol/tilegrid/TileGrid';
import OSM from 'ol/source/OSM';
import XYZ from 'ol/source/XYZ';
import Point from 'ol/geom/Point';
import GeoJSON from 'ol/format/GeoJSON';
import { Circle as CircleStyle, Fill, Stroke, Style, Text } from 'ol/style';
import { defaults as defaultControls } from 'ol/control';
import { DrawControl } from './DrawControl';
import { BasemapSelector, BasemapType } from './BasemapSelector';
import { Pencil, Eraser, Bug, Loader2 } from 'lucide-react'; // Added Loader2
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import proj4 from 'proj4';
import { register } from 'ol/proj/proj4';
import { transformExtent, get as getProj } from 'ol/proj';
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
  const [layer, setLayer] = useState<WebGLTileLayer | null>(null);
  const [compareLayer, setCompareLayer] = useState<WebGLTileLayer | null>(null);
  const baseLayerRef = useRef<TileLayer<OSM | XYZ> | null>(null);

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
  const [calculatedStats, setCalculatedStats] = useState<{ min: number, max: number } | null>(null);
  
  // Performance logging
  const loadStartTime = useRef<number>(0);

  if (cogUrl !== prevCogUrl) {
    setPrevCogUrl(cogUrl);
    setCalculatedStats(null); // Reset stats on URL change
    if (cogUrl) {
      setIsLoading(true);
      setErrorMsg(null);
      loadStartTime.current = performance.now();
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
    const baseLayer = new TileLayer({ source: getInitialSource() });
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


  const [loadingProgress, setLoadingProgress] = useState(0);
  const workerRef = useRef<Worker | null>(null);
  const pendingRequests = useRef<globalThis.Map<string, { resolve: (data: any) => void, reject: (err: any) => void }>>(new globalThis.Map());

  // Initialize unified worker
  useEffect(() => {
    const worker = new CogDecoderWorker();
    workerRef.current = worker;

    worker.onmessage = (e) => {
      const { type, id, data, metadata, error } = e.data;

      if (type === 'TILE_LOADED') {
        const req = pendingRequests.current.get(id);
        if (req) {
          req.resolve(data); // data is TypedArray
          pendingRequests.current.delete(id);
        }
      } else if (type === 'LOAD_SUCCESS') {
         const req = pendingRequests.current.get(id);
         if (req) {
             req.resolve(metadata);
             pendingRequests.current.delete(id);
         }
      } else if (type === 'TILE_EMPTY') {
          const req = pendingRequests.current.get(id);
          if (req) {
              req.resolve(new Float32Array(0)); // Empty
              pendingRequests.current.delete(id);
          }
      } else if (type === 'stats') {
          const { min, max } = e.data;
          // Resolve stats promise if it exists
          const req = pendingRequests.current.get(id);
          if (req) {
              req.resolve({ min, max });
              pendingRequests.current.delete(id);
          }
      } else if (type === 'ERROR' || type === 'CANCELLED') {
          const req = pendingRequests.current.get(id);
          if (req) {
              req.reject(new Error(error || 'Cancelled'));
              pendingRequests.current.delete(id);
          }
      }
    };

    worker.onerror = (err) => {
        console.error('Worker error:', err);
    };

    return () => {
        worker.terminate();
        workerRef.current = null;
    };
  }, []);

  // Helper to request from worker
  const postWorkerMessage = useCallback((message: any) => {
      return new Promise<any>((resolve, reject) => {
          if (!workerRef.current) {
              reject(new Error('Worker not initialized'));
              return;
          }
          const id = message.id || Math.random().toString(36).substring(2, 9);
          pendingRequests.current.set(id, { resolve, reject });
          workerRef.current.postMessage({ ...message, id });
      });
  }, []);

  // Fetch Image Stats & Metadata (Unified)
  useEffect(() => {
    if (!cogUrl) {
        setCalculatedStats(null);
        return;
    }
    
    const loadCog = async () => {
        setIsLoading(true);
        setErrorMsg(null);
        loadStartTime.current = performance.now();

        try {
            let timeoutId: any;
            const timeoutPromise = new Promise((_, reject) => {
                timeoutId = setTimeout(() => reject(new Error('Stats request timeout (30s)')), 30000);
            });
            
            const statsPromise = postWorkerMessage({ url: cogUrl, type: 'stats' });
            
            const stats = await Promise.race([statsPromise, timeoutPromise]);
            clearTimeout(timeoutId);

            console.log('Worker stats received:', stats.min, stats.max);
            setCalculatedStats({ min: stats.min, max: stats.max });

        } catch (err: any) {
            console.warn('Worker stats failed, falling back to defaults:', err);
            setErrorMsg(err.message || 'Failed to load image stats');
            setCalculatedStats({ min: 0, max: 65535 });
        } finally {
            setIsLoading(false);
        }
    };

    loadCog();
    
    return () => {
        // Cancel pending requests for this URL
        if (workerRef.current) {
            workerRef.current.postMessage({ type: 'CANCEL', url: cogUrl });
        }
    };
  }, [cogUrl, postWorkerMessage]);

  // Handle COG Layer updates (Overlay)
  useEffect(() => {
    if (!mapInstance.current || !cogUrl) {
        if (layer && mapInstance.current) {
            mapInstance.current.removeLayer(layer);
            setLayer(null);
        }
        return;
    }

    // REMOVED: if (!calculatedStats) return; 
    // We now allow rendering with default stats if calculated ones aren't ready yet.
    // const stats = calculatedStats || { min: 0, max: 255 };

    // Define renderSync first (needed for fallback and analysis modes)
    const renderSync = async () => {
         // Existing Logic for Sync Rendering
        if (layer && mapInstance.current) {
            mapInstance.current.removeLayer(layer);
        }

        const sources = [{ url: cogUrl }];
        if (analysisMode === 'difference' && cogUrlCompare) {
            sources.push({ url: cogUrlCompare });
        }

        // Before creating the source, try to ensure we have the projection registered
        // if we can guess it from the URL or metadata (though metadata might be missing here)
        // If renderAsync failed, we might still have some info.
        
        const source = new GeoTIFF({
            sources: sources as any,
            normalize: false 
        });

        // Handle source readiness to zoom to extent
        const handleSourceChange = () => {
             const state = source.getState();
             if (state === 'ready') {
                 setIsLoading(false);
                 source.getView().then((viewConfig) => {
                    if (!mapInstance.current || !viewConfig.extent) return;
                    
                    const sourceProjection = viewConfig.projection;
                    const mapProjection = mapInstance.current.getView().getProjection();
                    
                    let extentToFit = viewConfig.extent;
                    
                    // Crucial: If OpenLayers found a projection but it's not registered in proj4,
                    // we might need to handle it. Usually ol-geotiff handles it if it's common.
                    // But if it fails to fit, we might need transformExtent.
                    const sourceProj = sourceProjection ? getProj(sourceProjection) : null;
                    if (sourceProj && sourceProj.getCode() !== mapProjection.getCode()) {
                        try {
                            extentToFit = transformExtent(
                                viewConfig.extent,
                                sourceProjection,
                                mapProjection
                            );
                        } catch (e) {
                            console.warn('Sync transform failed', e);
                        }
                    }

                    mapInstance.current.getView().fit(extentToFit, { 
                        padding: [50, 50, 50, 50],
                        duration: 500
                    });
                 });
             } else if (state === 'error') {
                 setIsLoading(false);
                 setErrorMsg(t('failed_load_image'));
             }
        };
        source.on('change', handleSourceChange);

        const newLayer = new WebGLTileLayer({
            source: source,
            zIndex: 100
        });

        // Set initial style for renderSync
        const { min, max } = calculatedStats || { min: 0, max: 255 };
        const { bands } = vizParams;
        const style = {
            color: [
                'case',
                ['>', ['+', ['band', bands[0]], ['band', bands[1]], ['band', bands[2]]], 0],
                ['array', 
                    ['/', ['-', ['band', bands[0]], min], ['-', max, min]], 
                    ['/', ['-', ['band', bands[1]], min], ['-', max, min]], 
                    ['/', ['-', ['band', bands[2]], min], ['-', max, min]], 
                    1
                ],
                ['array', 0, 0, 0, 0]
            ],
        };
        newLayer.setStyle(style);

        newLayer.setOpacity(opacity);
        mapInstance.current?.addLayer(newLayer);
        setLayer(newLayer);
    };

    // Handle Analysis Mode or Comparison by falling back to Sync (for now)
    // To support analysis asynchronously, we would need to load both COGs in worker
    // ALWAYS use renderSync for now (GeoTIFF handles reprojection automatically)
    renderSync();
    return;

    const renderAsync = async () => {
        setIsLoading(true);
        setErrorMsg(null);
        try {
            // Request Metadata from worker
            const metadata = await postWorkerMessage({ type: 'LOAD_COG', url: cogUrl });
            
            if (!mapInstance.current) return;

            // Remove existing layer
            if (layer) {
                mapInstance.current.removeLayer(layer);
            }

            // Detect EPSG from GeoKeys if possible (Simplified)
            // geoKeys.ProjectedCSTypeGeoKey = 32636 (EPSG Code)
            let projection = 'EPSG:3857'; // Default Web Mercator
            if (metadata.geoKeys) {
                 const epsg = metadata.geoKeys.ProjectedCSTypeGeoKey || metadata.geoKeys.GeographicTypeGeoKey;
                 if (epsg) {
                     projection = `EPSG:${epsg}`;
                     // Ensure projection is defined in proj4
                     if (!proj4.defs(projection)) {
                         console.log(`Unknown projection ${projection}, fetching definition...`);
                         try {
                             const response = await fetch(`https://epsg.io/${epsg}.proj4`);
                             if (response.ok) {
                                 const def = await response.text();
                                 proj4.defs(projection, def);
                                 register(proj4);
                             }
                         } catch (e) {
                             console.warn('Failed to fetch projection definition', e);
                         }
                     }
                 }
            }

            // Sort resolutions (OpenLayers expects Descending: High Value (Low Zoom) -> Low Value (High Zoom))
            const resolutions = [...metadata.resolutions].sort((a: number, b: number) => b - a);
            
            const tileGrid = new TileGrid({
                origin: metadata.origin.slice(0, 2), // [x, y]
                resolutions: resolutions,
                tileSize: [metadata.tileWidth, metadata.tileHeight]
            });

            // Create DataTile Source
            const source = new DataTile({
                tileGrid: tileGrid,
                projection: projection,
                loader: (z, x, y) => {
                    const res = resolutions[z];
                    // Find image index
                    let imageIndex = 0;
                    let minDiff = Infinity;
                    for(let i=0; i<metadata.resolutions.length; i++) {
                         const diff = Math.abs(metadata.resolutions[i] - res);
                         if(diff < minDiff) {
                             minDiff = diff;
                             imageIndex = i;
                         }
                    }

                    return postWorkerMessage({
                        type: 'GET_TILE',
                        url: cogUrl,
                        z: imageIndex,
                        x, 
                        y
                    });
                },
                bandCount: metadata.samplesPerPixel || 4,
            });

            // Handle loading state
            source.on('tileloadstart', () => {
                if(loadingProgress < 100) setLoadingProgress(p => Math.min(p + 5, 90));
            });
            source.on('tileloadend', () => {
                 setLoadingProgress(100);
                 setTimeout(() => setLoadingProgress(0), 500);
            });
            source.on('tileloaderror', () => {
                 setLoadingProgress(0);
            });

            const newLayer = new WebGLTileLayer({
                source: source,
                zIndex: 100,
                opacity: opacity
            });

            // Set initial style for the layer
            const { min, max } = calculatedStats || { min: 0, max: 255 };
            const { bands } = vizParams;
            const initialStyle = {
                color: [
                    'case',
                    ['>', ['+', ['band', bands[0]], ['band', bands[1]], ['band', bands[2]]], 0],
                    ['array', 
                        ['/', ['-', ['band', bands[0]], min], ['-', max, min]], 
                        ['/', ['-', ['band', bands[1]], min], ['-', max, min]], 
                        ['/', ['-', ['band', bands[2]], min], ['-', max, min]], 
                        1
                    ],
                    ['array', 0, 0, 0, 0]
                ],
            };
            newLayer.setStyle(initialStyle);

            mapInstance.current.addLayer(newLayer);
            setLayer(newLayer);
            
            // Zoom to extent
            if (metadata.bbox) {
                 const extent = [metadata.bbox[0], metadata.bbox[1], metadata.bbox[2], metadata.bbox[3]];
                 const mapProjection = mapInstance.current.getView().getProjection();
                 
                 let extentToFit = extent;
                  // Transform extent to map projection if different
                  if (projection !== mapProjection.getCode()) {
                     try {
                         extentToFit = transformExtent(extent, projection, mapProjection.getCode());
                     } catch(e) {
                         console.warn('Extent transform failed:', e);
                         // Fallback: keep original extent
                         extentToFit = extent;
                     }
                  }
                  
                 mapInstance.current.getView().fit(extentToFit, { padding: [50, 50, 50, 50], duration: 500 });
            }
            
            setIsLoading(false);

        } catch (err) {
            console.warn('Async rendering failed, falling back to sync:', err);
            renderSync();
        }
    };

    // Try Async First
    renderAsync();

  }, [cogUrl, postWorkerMessage, analysisMode, cogUrlCompare]); // Removed opacity, t and calculatedStats to prevent unnecessary layer recreations

  // Helper for normalizing band values based on calculated stats
  const normalize = (bandIndex: number, min: number, max: number) => {
      return ['/', ['-', ['band', bandIndex], min], ['-', max, min]];
  };

  // Update Opacity
  useEffect(() => {
    if (layer) {
      layer.setOpacity(opacity);
    }
    if (compareLayer) {
        compareLayer.setOpacity(opacity);
    }
  }, [opacity, layer, compareLayer]);


  // Handle Comparison Layer (Swipe)
  useEffect(() => {
    if (!mapInstance.current || analysisMode !== 'swipe' || !cogUrlCompare) {
      if (compareLayer && mapInstance.current) {
        mapInstance.current.removeLayer(compareLayer);
        setCompareLayer(null);
      }
      return;
    }

    // Note: For comparison layer, we currently keep normalize: true for simplicity
    // unless we want to share stats. If stutter persists, we should optimize this too.
    const source = new GeoTIFF({
      sources: [{ url: cogUrlCompare }],
      normalize: true
    });

    const newLayer = new WebGLTileLayer({
      source: source,
      zIndex: 101 // Slightly above main COG
    });

    mapInstance.current.addLayer(newLayer);
    setCompareLayer(newLayer);

  }, [cogUrlCompare, analysisMode]); // compareLayer omitted to avoid loop

  // Handle Swipe Interaction (Visual clipping)
  useEffect(() => {
    if (!mapInstance.current || !layer || analysisMode !== 'swipe' || !compareLayer) {
        return;
    }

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

  }, [analysisMode, cogUrl, cogUrlCompare, layer, compareLayer]);

  // Handle Visualization / Analysis Style Updates
  useEffect(() => {
    if (!layer) return;

    // Use calculated stats or fall back to defaults (0-255 or 0-65535 based on common COG types)
    // Most Sentinel/Landsat COGs are 16-bit, but TCI (True Color) is 8-bit.
    // Defaulting to 0-255 for now as a safe visual fallback.
    const { min, max } = calculatedStats || { min: 0, max: 255 };
    let style;

    if (analysisMode === 'ndvi') {
      // NDVI = (NIR - Red) / (NIR + Red)
      // Standard 4-band COG (R, G, B, NIR) -> Red=1, NIR=4
      // NDVI is independent of scaling (ratio), so we can use raw bands directly
      // However, we need to map the result (-1 to 1) to colors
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
      // We normalize bands first to ensure comparable ranges
      const b1 = normalize(4, min, max); // NIR Img1
      // For Img2 (bands 5-8), we assume same stats for now (simplified) or ideally calculate stats for img2 too
      // Since cogUrlCompare creates a separate source usually, but here 'sources' has 2 urls? 
      // Wait, GeoTIFF source with multiple sources treats them as combined bands?
      // Yes, bands 1-4 from source1, 5-8 from source2.
      // So we use same normalization for Img2 (bands 8 vs 4)
      const b2 = normalize(8, min, max); 

      style = {
        color: [
          'interpolate',
          ['linear'],
          ['-', b2, b1],
          -0.5, [255, 0, 0, 1],   // Sharp decrease: Red
          0, [255, 255, 255, 0],  // No change: Transparent
          0.5, [0, 255, 0, 1]     // Sharp increase: Green
        ]
      };
    } else {
      const { bands } = vizParams;
      // Normal RGB visualization
      // We must normalize raw values to 0-1 for display
      style = {
        color: [
          'case',
          // If sum is > 0 (data exists)
          ['>', ['+', ['band', bands[0]], ['band', bands[1]], ['band', bands[2]]], 0],
          ['array', 
            normalize(bands[0], min, max), 
            normalize(bands[1], min, max), 
            normalize(bands[2], min, max), 
            1
          ],
          ['array', 0, 0, 0, 0] // Transparent if no data
        ],
      };
    }
    
    layer.setStyle(style);
  }, [vizParams, cogUrl, analysisMode, cogUrlCompare, calculatedStats, layer]);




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
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-50 pointer-events-none flex-col gap-4">
          <div className="text-white bg-gray-900 px-6 py-4 rounded-lg shadow-xl border border-gray-700 flex flex-col items-center gap-3 min-w-[200px]">
            <Loader2 className="animate-spin text-blue-500" size={32} />
            <span className="font-medium text-sm">{t('loading_satellite_image')}</span>
            
            {loadingProgress > 0 && (
                 <div className="w-full bg-gray-700 rounded-full h-1.5 mt-1 overflow-hidden">
                     <div 
                        className="bg-blue-500 h-full rounded-full transition-all duration-300 ease-out" 
                        style={{ width: `${loadingProgress}%` }} 
                     />
                 </div>
            )}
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
