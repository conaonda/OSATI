import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useVirtualizer } from '@tanstack/react-virtual';
import { ArrowLeft, Globe, Download } from 'lucide-react';

import { useTranslation } from 'react-i18next';
import { MapComponent } from '../components/MapComponent';
import { ImageThumbnail } from '../components/ImageThumbnail';
import { ExportModal } from '../components/ExportModal';
import { ImageDetailModal } from '../components/ImageDetailModal';
import { SearchFilters, FilterState } from '../components/SearchFilters';
import { Image } from '../types/image';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export function PublicCollection() {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [collection, setCollection] = useState<any>(null);
  const [items, setItems] = useState<Image[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [, setFilters] = useState<FilterState>({});

  
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  
  // Modal State
  const [detailImage, setDetailImage] = useState<Image | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Viz params for map (read-only default)

  const vizParams = { min: 0, max: 255, bands: [1, 2, 3] };
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  const parentRef = useRef<HTMLDivElement>(null);

  const rowVirtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 142, // 128px height + 2px border + 12px gap
    overscan: 5,
    getItemKey: (index) => items[index]?.id,
  });

  const getQueryParams = (filterParams: FilterState) => {
    const params = new URLSearchParams();
    if (filterParams.q) params.set('q', filterParams.q);
    
    if (filterParams.dateRange?.start) params.set('start_date', filterParams.dateRange.start);
    if (filterParams.dateRange?.end) params.set('end_date', filterParams.dateRange.end);
    if (filterParams.cloudCover !== undefined && filterParams.cloudCover < 100) params.set('max_cloud_cover', String(filterParams.cloudCover));
    if (filterParams.sources?.length) params.set('source', filterParams.sources.join(','));
    if (filterParams.sortBy) params.set('sort_by', filterParams.sortBy);
    if (filterParams.sortOrder) params.set('sort_order', filterParams.sortOrder);
    return params;
  };

  const fetchItems = useCallback(async (filterParams: FilterState) => {
    try {
      const params = getQueryParams(filterParams);
      const res = await fetch(`${API_URL}/collections/${id}/items?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to fetch items');
      const data = await res.json();
      setItems(data);
    } catch (err) {
      console.error(err);
    }
  }, [id]);

  useEffect(() => {
    // Fetch collection details
    fetch(`${API_URL}/collections/${id}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(res.statusText);
        const colData = await res.json();
        setCollection(colData);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setError('Collection not found or private');
        setLoading(false);
      });

    // Initial items fetch if no params (otherwise SearchFilters or handleSearch will trigger it)
    if (Array.from(searchParams.keys()).length === 0) {
      fetchItems({});
    }
  }, [id, searchParams, fetchItems]);

  const handleFilterSearch = (newFilters: FilterState) => {
    setFilters(newFilters);
    const params = getQueryParams(newFilters);
    setSearchParams(params);
    fetchItems(newFilters);
  };

  if (loading) return <div className="h-screen bg-black text-white flex items-center justify-center">{t('loading')}</div>;
  if (error) return <div className="h-screen bg-black text-white flex flex-col items-center justify-center gap-4">
    <div className="text-xl text-red-400">{error}</div>
    <button onClick={() => navigate('/')} className="text-blue-400 hover:underline">{t('go_home')}</button>
  </div>;

  return (
    <div className="flex w-screen h-screen bg-black">
      {/* Sidebar - Read Only */}
      <div className="w-80 bg-[#1a1a1a] border-r border-[#333] flex flex-col text-white">
        <div className="p-4 border-b border-[#333]">
          <button onClick={() => navigate('/')} className="mb-4 flex items-center gap-2 text-gray-400 hover:text-white">
            <ArrowLeft size={16} /> {t('back_to_osati')}
          </button>
          
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 overflow-hidden">
              <Globe size={18} className="text-green-400 flex-shrink-0" />
              <h1 className="text-xl font-bold truncate">{collection?.name}</h1>
            </div>
            <button 
              onClick={() => setIsExportModalOpen(true)}
              className="p-2 text-gray-400 hover:text-white hover:bg-[#333] rounded transition-colors"
              title={t('export_collection')}
            >
              <Download size={18} />
            </button>
          </div>
          <div className="text-xs text-gray-500">
            {t('public_collection_items', { count: items.length })}
          </div>
        </div>

        <div className="p-4 border-b border-[#333] space-y-4">
          <SearchFilters key={id} onSearch={handleFilterSearch} />
        </div>

        <div ref={parentRef} className="flex-1 overflow-y-auto p-4 custom-scrollbar">
          <div
            style={{
              height: `${rowVirtualizer.getTotalSize()}px`,
              width: '100%',
              position: 'relative',
            }}
          >
            {rowVirtualizer.getVirtualItems().map((virtualItem) => {
              const img = items[virtualItem.index];
              return (
                <div
                  key={virtualItem.key}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '130px',
                    transform: `translateY(${virtualItem.start}px)`,
                  }}
                >
                  <div 
                    onClick={() => setSelectedImage(img.url)}
                    className={`
                      group relative flex flex-col bg-[#2a2a2a] rounded-md border overflow-hidden cursor-pointer transition-all h-full
                      ${selectedImage === img.url ? 'border-blue-500 ring-1 ring-blue-500' : 'border-[#333] hover:border-[#555]'}
                    `}
                  >
                    <div className="h-32 w-full bg-black relative">
                      <ImageThumbnail 
                          src={img.thumbnail_url} 
                          alt={img.title || t('image')} 
                          className="w-full h-full object-cover"
                          onViewDetail={() => {
                            setDetailImage(img);
                            setIsModalOpen(true);
                          }}
                        />
                        
                        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-2 pointer-events-none">
                          <div className="text-xs font-bold truncate">{img.title || t('untitled')}</div>
                          <div className="text-[10px] text-gray-300">
                            {new Date(img.created_at).toLocaleDateString()}
                          </div>
                        </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Map - Read Only */}
      <div className="flex-1 relative">
        <MapComponent 
          cogUrl={selectedImage} 
          vizParams={vizParams}
          onSelectImage={setSelectedImage}
        />
        {!selectedImage && (
          <div className="absolute top-5 left-1/2 -translate-x-1/2 bg-black/70 px-4 py-2 rounded-full text-white pointer-events-none z-10">
            {t('select_image_to_view')}
          </div>
        )}
      </div>

      {/* Export Modal */}
      {collection && (
        <ExportModal
          isOpen={isExportModalOpen}
          onClose={() => setIsExportModalOpen(false)}
          type="collection"
          id={collection.id} // or collection.id (from fetch) might be string/number. collection object usually has id.
          name={collection.name}
        />
      )}

      {/* Image Detail Modal */}
      <ImageDetailModal 
        image={detailImage} 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onViewOnMap={(url) => setSelectedImage(url)} 
      />
    </div>
  );
}
