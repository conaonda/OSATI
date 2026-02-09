import { useEffect, useRef } from 'react';
import Draw from 'ol/interaction/Draw';
import VectorSource from 'ol/source/Vector';
import VectorLayer from 'ol/layer/Vector';
import { Style, Stroke, Fill, Circle as CircleStyle } from 'ol/style';
import { Map } from 'ol';
import type BaseLayer from 'ol/layer/Base';
import GeoJSON from 'ol/format/GeoJSON';
import { useAuth } from '../context/AuthContext';

interface DrawControlProps {
  map: Map | null;
  onDrawEnd: (geometry: any) => void;
  active: boolean;
  onSaveSuccess?: () => void;
  clearFeatures?: boolean; // true일 때 그려진 AOI 삭제
  onClearComplete?: () => void; // 삭제 완료 콜백
}

export function DrawControl({ map, onDrawEnd, active, onSaveSuccess, clearFeatures, onClearComplete }: DrawControlProps) {
  const sourceRef = useRef(new VectorSource());
  const layerRef = useRef<BaseLayer | null>(null);
  const drawRef = useRef<Draw | null>(null);
  const { token } = useAuth();

  // clearFeatures가 true가 되면 source 초기화
  useEffect(() => {
    if (clearFeatures && sourceRef.current) {
      sourceRef.current.clear();
      if (onClearComplete) {
        onClearComplete();
      }
    }
  }, [clearFeatures, onClearComplete]);

  useEffect(() => {
    if (!map) return;

    // Create layer if not exists
    if (!layerRef.current) {
      const layer = new VectorLayer({
        source: sourceRef.current,
        style: new Style({
          fill: new Fill({ color: 'rgba(255, 255, 255, 0.2)' }),
          stroke: new Stroke({ color: '#ffcc33', width: 2 }),
          image: new CircleStyle({
            radius: 7,
            fill: new Fill({ color: '#ffcc33' }),
          }),
        }),
      });
      layerRef.current = layer;
      map.addLayer(layer);
    }

    if (active) {
      const draw = new Draw({
        source: sourceRef.current,
        type: 'Polygon',
      });

      draw.on('drawend', async (event) => {
        const geometry = event.feature.getGeometry();
        if (geometry) {
          onDrawEnd(geometry);

          const format = new GeoJSON();
          const geojson = format.writeGeometryObject(geometry);

          try {
            const response = await fetch('http://localhost:3000/annotations', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
              },
              body: JSON.stringify({
                geometry: geojson,
                type: 'aoi',
              }),
            });

            if (!response.ok) {
              throw new Error('Failed to save annotation');
            }

            if (onSaveSuccess) {
              onSaveSuccess();
            }
          } catch (error) {
            console.error('Error persisting AOI:', error);
            // Handle error gracefully - maybe show a notification if there's a UI for it
            // For now, we'll just log it as per "Handle the fetch error gracefully"
          }
        }
      });

      map.addInteraction(draw);
      drawRef.current = draw;
    } else {
      if (drawRef.current) {
        map.removeInteraction(drawRef.current);
        drawRef.current = null;
      }
    }

    return () => {
      if (drawRef.current && map) {
        map.removeInteraction(drawRef.current);
      }
    };
  }, [map, active, token, onDrawEnd, onSaveSuccess]);

  return null;
}
