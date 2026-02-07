import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Layers, Map as MapIcon, Check } from 'lucide-react';

export type BasemapType = 'osm' | 'carto-dark' | 'carto-light' | 'terrain';

interface BasemapSelectorProps {
  currentBasemap: BasemapType;
  onBasemapChange: (basemap: BasemapType) => void;
}

export function BasemapSelector({ currentBasemap, onBasemapChange }: BasemapSelectorProps) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  const basemaps: { id: BasemapType; label: string }[] = [
    { id: 'osm', label: t('basemap_osm') || 'OpenStreetMap' },
    { id: 'carto-dark', label: t('basemap_carto_dark') || 'CartoDB Dark' },
    { id: 'carto-light', label: t('basemap_carto_light') || 'CartoDB Light' },
    { id: 'terrain', label: t('basemap_terrain') || 'Terrain' }, // Using OpenTopoMap as alternative
  ];

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`p-2 rounded backdrop-blur-sm border border-white/20 shadow-lg transition-colors ${
          isOpen 
            ? 'bg-blue-600 text-white' 
            : 'bg-black/50 text-gray-300 hover:bg-black/70'
        }`}
        title={t('select_basemap') || 'Select Basemap'}
      >
        <Layers size={20} />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-48 bg-gray-900/90 backdrop-blur-md border border-gray-700 rounded-lg shadow-xl overflow-hidden z-50">
          <div className="py-1">
              {basemaps.map((basemap) => (
                <button
                  key={basemap.id}
                  onClick={() => {
                    onBasemapChange(basemap.id);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left px-4 py-2 text-sm flex items-center justify-between hover:bg-gray-800 transition-colors ${
                    currentBasemap === basemap.id ? 'text-blue-400 bg-gray-800/50' : 'text-gray-300'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {basemap.id === 'osm' && <MapIcon size={14} />}
                    {basemap.label}
                  </span>
                  {currentBasemap === basemap.id && <Check size={14} />}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
  );
}
