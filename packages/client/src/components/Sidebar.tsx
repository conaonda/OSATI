import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Layers, Image as ImageIcon, Plus, RefreshCw, LogIn, LogOut, FolderHeart, LayoutDashboard, Download, Sun, Moon, Activity, Code } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useVirtualizer } from '@tanstack/react-virtual';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';
import { Collections } from './Collections';
import { DownloadHistory } from './DownloadHistory';
import { SearchFilters, FilterState } from './SearchFilters';
import { ImageDetailModal } from './ImageDetailModal';
import { ImageThumbnail } from './ImageThumbnail';
import { AnalysisTools, AnalysisMode } from './AnalysisTools';
import { AnnotationManager } from './AnnotationManager';
import { DeveloperSettings } from './DeveloperSettings';
import { Image } from '../types/image';

interface SidebarProps {
  vizParams: { min: number; max: number; bands: number[] };
  setVizParams: (params: any) => void;
  opacity: number;
  setOpacity: (opacity: number) => void;
  onSelectImage: (url: string, id?: number) => void;
  analysisMode: AnalysisMode;
  setAnalysisMode: (mode: AnalysisMode) => void;
  cogUrlCompare: string | null;
  setCogUrlCompare: (url: string | null) => void;
  onRefreshAnnotations: () => void;
  activeImageId?: number;
  aoiBbox?: string; // 지도에서 그린 AOI bbox
  onClearAoi?: () => void; // AOI 초기화 콜백
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export function Sidebar({ 
  vizParams, 
  setVizParams,
  opacity,
  setOpacity,
  onSelectImage,
  analysisMode,
  setAnalysisMode,
  cogUrlCompare,
  setCogUrlCompare,
  onRefreshAnnotations,
  activeImageId,
  aoiBbox,
  onClearAoi
}: SidebarProps) {

  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<'layers' | 'library' | 'collections' | 'downloads' | 'analysis' | 'developer'>('library');
  const [images, setImages] = useState<Image[]>([]);
  const [newUrl, setNewUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const [filters, setFilters] = useState<FilterState>({});
  
  // Virtualization
  const parentRef = useRef<HTMLDivElement>(null);
  const rowVirtualizer = useVirtualizer({
    count: images.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 100,
    overscan: 5,
  });
  
  // Modal State
  const [detailImage, setDetailImage] = useState<Image | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const openDetail = (img: Image, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setDetailImage(img);
    setIsModalOpen(true);
  };

  const fetchImages = useCallback(async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({ limit: '50' });
      if (filters.q) queryParams.append('q', filters.q);
      if (filters.dateRange?.start) queryParams.append('start_date', filters.dateRange.start);
      if (filters.dateRange?.end) queryParams.append('end_date', filters.dateRange.end);
      if (filters.cloudCover !== undefined) queryParams.append('max_cloud_cover', String(filters.cloudCover));
      if (filters.sources && filters.sources.length > 0) {
        queryParams.append('source', filters.sources.join(','));
      }
      if (filters.sortBy) queryParams.append('sort_by', filters.sortBy);
      if (filters.sortOrder) queryParams.append('sort_order', filters.sortOrder);
      if (filters.bbox) queryParams.append('bbox', filters.bbox);

      const res = await fetch(`${API_URL}/images?${queryParams.toString()}`);
      const data = await res.json();
      setImages(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchImages();
  }, [fetchImages]);

  const handleAddImage = async () => {
    if (!newUrl) return;
    try {
      await fetch(`${API_URL}/images`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: newUrl, type: 'cog', title: 'User Added' })
      });
      setNewUrl('');
      fetchImages();
    } catch {
      alert(t('add_image_fail'));
    }
  };

  return (
    <div className="w-80 bg-white dark:bg-[#1a1a1a] border-r border-gray-200 dark:border-[#333] flex flex-col text-gray-900 dark:text-white h-full overflow-hidden">
      {/* Top Header Section */}
      <div className="p-4 border-b border-gray-200 dark:border-[#333] flex flex-col gap-3">
        <button 
          onClick={() => navigate('/dashboard')}
          className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white rounded flex items-center justify-center gap-2 transition-colors font-medium text-sm"
        >
          <LayoutDashboard size={16} /> {t('dashboard')}
        </button>

        <div className="flex bg-gray-100 dark:bg-[#222] rounded overflow-hidden border border-gray-200 dark:border-[#333]">
          <button 
            onClick={() => setActiveTab('library')}
            className={`flex-1 p-3 flex items-center justify-center gap-2 hover:bg-gray-200 dark:hover:bg-[#333] transition-colors ${activeTab === 'library' ? 'bg-gray-200 dark:bg-[#333] text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'}`}
            title={t('library')}
          >
            <ImageIcon size={18} />
          </button>
          <button 
            onClick={() => setActiveTab('collections')}
            className={`flex-1 p-3 flex items-center justify-center gap-2 hover:bg-gray-200 dark:hover:bg-[#333] transition-colors ${activeTab === 'collections' ? 'bg-gray-200 dark:bg-[#333] text-pink-600 dark:text-pink-400' : 'text-gray-500 dark:text-gray-400'}`}
            title={t('my_collections')}
          >
            <FolderHeart size={18} />
          </button>
          <button 
            onClick={() => setActiveTab('downloads')}
            className={`flex-1 p-3 flex items-center justify-center gap-2 hover:bg-gray-200 dark:hover:bg-[#333] transition-colors ${activeTab === 'downloads' ? 'bg-gray-200 dark:bg-[#333] text-green-600 dark:text-green-400' : 'text-gray-500 dark:text-gray-400'}`}
            title={t('download')}
          >
            <Download size={18} />
          </button>
          <button 
            onClick={() => setActiveTab('layers')}
            className={`flex-1 p-3 flex items-center justify-center gap-2 hover:bg-gray-200 dark:hover:bg-[#333] transition-colors ${activeTab === 'layers' ? 'bg-gray-200 dark:bg-[#333] text-orange-600 dark:text-orange-400' : 'text-gray-500 dark:text-gray-400'}`}
            title={t('visualize')}
          >
            <Layers size={18} />
          </button>
          <button 
            onClick={() => setActiveTab('analysis')}
            className={`flex-1 p-3 flex items-center justify-center gap-2 hover:bg-gray-200 dark:hover:bg-[#333] transition-colors ${activeTab === 'analysis' ? 'bg-gray-200 dark:bg-[#333] text-red-600 dark:text-red-400' : 'text-gray-500 dark:text-gray-400'}`}
            title={t('analysis')}
          >
            <Activity size={18} />
          </button>
          <button 
            onClick={() => setActiveTab('developer')}
            className={`flex-1 p-3 flex items-center justify-center gap-2 hover:bg-gray-200 dark:hover:bg-[#333] transition-colors ${activeTab === 'developer' ? 'bg-gray-200 dark:bg-[#333] text-indigo-600 dark:text-indigo-400' : 'text-gray-500 dark:text-gray-400'}`}
            title={t('developer')}
          >
            <Code size={18} />
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div 
        ref={parentRef} 
        className="flex-1 overflow-y-auto p-4 custom-scrollbar bg-white dark:bg-[#1a1a1a]"
      >
        {activeTab === 'collections' ? (
          <Collections />
        ) : activeTab === 'downloads' ? (
          <DownloadHistory onSelectImage={onSelectImage} />
        ) : activeTab === 'analysis' ? (
          <div className="flex flex-col gap-8">
            <AnalysisTools 
              mode={analysisMode} 
              setMode={setAnalysisMode} 
              comparisonUrl={cogUrlCompare || ''} 
              setComparisonUrl={setCogUrlCompare} 
            />
            
            <hr className="border-gray-200 dark:border-white/10" />
            
            <AnnotationManager 
              onRefreshMap={onRefreshAnnotations} 
              activeImageId={activeImageId}
            />
          </div>
        ) : activeTab === 'developer' ? (
          <DeveloperSettings />
        ) : activeTab === 'library' ? (
          <div className="flex flex-col gap-4">
            <SearchFilters onSearch={setFilters} bbox={aoiBbox} onClearBbox={onClearAoi} />
            
            <div className="flex gap-2">
              <input 
                type="text" 
                placeholder={t('paste_cog_url')} 
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                className="flex-1 p-2 rounded bg-gray-100 dark:bg-[#222] border border-gray-200 dark:border-[#333] text-gray-900 dark:text-white text-xs focus:border-blue-500 outline-none"
              />
              <button 
                onClick={handleAddImage}
                className="p-2 bg-blue-600 hover:bg-blue-500 rounded text-white transition-colors"
              >
                <Plus size={18} />
              </button>
            </div>
            
            <div className="flex justify-between items-center text-gray-500 dark:text-gray-400">
              <h3 className="text-xs font-bold uppercase tracking-wider">{t('recent_images')}</h3>
              <button onClick={fetchImages} className="hover:text-gray-900 dark:hover:text-white transition-colors">
                <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              </button>
            </div>

            <div className="space-y-2">
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="flex bg-white dark:bg-[#2a2a2a] rounded-md border border-gray-200 dark:border-[#333] overflow-hidden mb-2 shadow-sm dark:shadow-none">
                    <div className="w-20 h-20 flex-shrink-0">
                      <Skeleton width="100%" height="100%" baseColor={theme === 'dark' ? "#333" : "#e5e7eb"} highlightColor={theme === 'dark' ? "#444" : "#f3f4f6"} borderRadius={0} />
                    </div>
                    <div className="flex-1 p-2 flex flex-col justify-center gap-1">
                      <Skeleton width="80%" height={14} baseColor={theme === 'dark' ? "#333" : "#e5e7eb"} highlightColor={theme === 'dark' ? "#444" : "#f3f4f6"} />
                      <Skeleton width="60%" height={10} baseColor={theme === 'dark' ? "#333" : "#e5e7eb"} highlightColor={theme === 'dark' ? "#444" : "#f3f4f6"} />
                      <Skeleton width="40%" height={8} baseColor={theme === 'dark' ? "#333" : "#e5e7eb"} highlightColor={theme === 'dark' ? "#444" : "#f3f4f6"} />
                    </div>
                  </div>
                ))
              ) : images.length === 0 ? (
                <div className="text-sm text-gray-500 dark:text-gray-400 italic">{t('no_results')}</div>
              ) : (
                <div
                  style={{
                    height: `${rowVirtualizer.getTotalSize()}px`,
                    width: '100%',
                    position: 'relative',
                  }}
                >
                  {rowVirtualizer.getVirtualItems().map((virtualItem) => {
                    const img = images[virtualItem.index];
                    return (
                      <div
                        key={img.id}
                        data-index={virtualItem.index}
                        ref={rowVirtualizer.measureElement}
                        style={{
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          width: '100%',
                          transform: `translateY(${virtualItem.start}px)`,
                        }}
                        className="pb-2"
                      >
                        <div 
                          className="group relative flex bg-white dark:bg-[#2a2a2a] rounded-md border border-gray-200 dark:border-[#333] overflow-hidden hover:border-blue-400 dark:hover:border-[#444] transition-all cursor-pointer shadow-sm dark:shadow-none"
                          onClick={() => onSelectImage(img.url, img.id)}
                        >
                          <div className="w-20 h-20 flex-shrink-0 relative">
                            <ImageThumbnail 
                              src={img.thumbnail_url} 
                              alt={img.title || t('untitled')} 
                              className="w-full h-full"
                              onViewDetail={() => openDetail(img)}
                            />
                          </div>

                          <div className="flex-1 p-2 min-w-0">
                            <div className="text-xs font-bold truncate text-gray-900 dark:text-white mb-1">{img.title || t('untitled')}</div>
                             <div className="text-[10px] text-gray-500 dark:text-gray-400 truncate mb-1">
                               {(() => {
                                 if (!img.metadata) return img.url;
                                 try {
                                   const meta = typeof img.metadata === 'string' ? JSON.parse(img.metadata) : img.metadata;
                                   return meta?.sourceName || img.url;
                                 } catch {
                                   return img.url;
                                 }
                               })()}
                             </div>
                            <div className="text-[9px] text-gray-500 dark:text-gray-400 dark:text-gray-600 uppercase">
                              {new Date(img.created_at).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            <div>
              <label className="block mb-2 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">{t('min_max_value')}</label>
              <div className="flex gap-2">
                <input 
                  type="number" 
                  value={vizParams.min} 
                  onChange={(e) => setVizParams({...vizParams, min: Number(e.target.value)})}
                  className="flex-1 p-2 bg-gray-100 dark:bg-[#222] border border-gray-200 dark:border-[#333] rounded text-gray-900 dark:text-white text-xs"
                />
                <input 
                  type="number" 
                  value={vizParams.max} 
                  onChange={(e) => setVizParams({...vizParams, max: Number(e.target.value)})}
                  className="flex-1 p-2 bg-gray-100 dark:bg-[#222] border border-gray-200 dark:border-[#333] rounded text-gray-900 dark:text-white text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block mb-2 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">{t('rgb_bands')}</label>
              <div className="flex gap-2">
                {['R', 'G', 'B'].map((channel, idx) => (
                  <div key={channel} className="flex-1">
                    <div className="text-[9px] text-gray-500 dark:text-gray-400 mb-1 text-center font-bold">{channel}</div>
                    <input 
                      type="number" 
                      min="1"
                      value={vizParams.bands[idx]} 
                      onChange={(e) => {
                        const newBands = [...vizParams.bands];
                        newBands[idx] = Number(e.target.value);
                        setVizParams({...vizParams, bands: newBands});
                      }}
                      className="w-full p-2 bg-gray-100 dark:bg-[#222] border border-gray-200 dark:border-[#333] rounded text-gray-900 dark:text-white text-xs text-center"
                    />
                  </div>
                ))}
              </div>
            </div>
            
            <div className="p-3 bg-gray-100 dark:bg-[#222] rounded border border-gray-200 dark:border-[#333] text-[11px] text-gray-500 dark:text-gray-400 italic leading-relaxed">
              {t('visual_tip')}
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">{t('opacity')}</label>
                <span className="text-[10px] font-mono text-blue-500">{Math.round(opacity * 100)}%</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="1" 
                step="0.01" 
                value={opacity} 
                onChange={(e) => setOpacity(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-gray-200 dark:bg-[#333] rounded-lg appearance-none cursor-pointer accent-blue-600"
              />
            </div>
          </div>
        )}
      </div>

      {/* User / Logout Section */}
      <div className="p-4 border-t border-gray-200 dark:border-[#333] bg-gray-50 dark:bg-[#1a1a1a]">
        <div className="flex items-center justify-between mb-4">
          <div className="text-[10px] text-gray-500 dark:text-gray-400 uppercase font-bold tracking-tight">{t('theme')}</div>
          <button 
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="p-2 rounded-md hover:bg-gray-200 dark:hover:bg-[#222] transition-all text-gray-600 dark:text-gray-400"
            title={theme === 'dark' ? t('light_mode') : t('dark_mode')}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>

        {user ? (
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <div className="text-[10px] text-gray-500 dark:text-gray-400 uppercase font-bold tracking-tight">{t('welcome')}</div>
              <div className="text-xs font-bold text-gray-900 dark:text-white truncate">{user.name} ({user.country})</div>
            </div>
            <button 
              onClick={logout} 
              className="p-2 text-gray-500 dark:text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-[#222] rounded transition-all" 
              title={t('logout')}
            >
              <LogOut size={18} />
            </button>
          </div>
        ) : (
          <Link 
            to="/login"
            className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white rounded flex items-center justify-center gap-2 transition-colors font-bold text-sm"
          >
            <LogIn size={16} /> {t('login')}
          </Link>
        )}
      </div>

      <ImageDetailModal 
        image={detailImage} 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onViewOnMap={onSelectImage} 
      />
    </div>
  );
}

