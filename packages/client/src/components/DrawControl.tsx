import { useEffect, useRef } from 'react';
import Draw from 'ol/interaction/Draw';
import VectorSource from 'ol/source/Vector';
import VectorLayer from 'ol/layer/Vector';
import { Style, Stroke, Fill, Circle as CircleStyle } from 'ol/style';
import { Map } from 'ol';
import type BaseLayer from 'ol/layer/Base';

interface DrawControlProps {
  map: Map | null;
  onDrawEnd: (geometry: any) => void;
  active: boolean;
}

export function DrawControl({ map, onDrawEnd, active }: DrawControlProps) {
  const sourceRef = useRef(new VectorSource());
  const layerRef = useRef<BaseLayer | null>(null);
  const drawRef = useRef<Draw | null>(null);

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

      draw.on('drawend', (event) => {
        const geometry = event.feature.getGeometry();
        if (geometry) {
          onDrawEnd(geometry);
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
  }, [map, active]);

  return null;
}
