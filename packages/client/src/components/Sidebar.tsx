import { useState, useEffect } from 'react';
import { Layers, Image as ImageIcon, Plus, RefreshCw, LogIn, LogOut, FolderHeart, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Collections } from './Collections';
import { SearchFilters, FilterState } from './SearchFilters';
import { ImageDetailModal } from './ImageDetailModal';
import { ImageThumbnail } from './ImageThumbnail';
import { Image } from '../types/image';

interface SidebarProps {
  vizParams: { min: number; max: number; bands: number[] };
  setVizParams: (params: any) => void;
  onSelectImage: (url: string) => void;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export function Sidebar({ vizParams, setVizParams, onSelectImage }: SidebarProps) {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<'layers' | 'library' | 'collections'>('library');
  const [images, setImages] = useState<Image[]>([]);
  const [newUrl, setNewUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [filters, setFilters] = useState<FilterState>({});
  
  // Modal State
  const [detailImage, setDetailImage] = useState<Image | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const openDetail = (img: Image, e: React.MouseEvent) => {
    e.stopPropagation();
    setDetailImage(img);
    setIsModalOpen(true);
  };

  useEffect(() => {
    fetchImages();
  }, [filters]);

  const fetchImages = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({ limit: '50' });
      
      // 검색어
      if (filters.q) queryParams.append('q', filters.q);

      // 날짜 범위 필터
      if (filters.dateRange?.start) queryParams.append('start_date', filters.dateRange.start);
      if (filters.dateRange?.end) queryParams.append('end_date', filters.dateRange.end);
      
      // 구름량 필터
      if (filters.cloudCover !== undefined) queryParams.append('max_cloud_cover', String(filters.cloudCover));
      
      // 데이터 소스 필터
      if (filters.sources && filters.sources.length > 0) {
        queryParams.append('source', filters.sources.join(','));
      }
      
      // 정렬 옵션
      if (filters.sortBy) queryParams.append('sort_by', filters.sortBy);
      if (filters.sortOrder) queryParams.append('sort_order', filters.sortOrder);

      const res = await fetch(`${API_URL}/images?${queryParams.toString()}`);
      const data = await res.json();
      setImages(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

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
    } catch (e) {
      alert(t('add_image_fail'));
    }
  };

  return (
    <div style={{ width: '320px', height: '100%', background: '#1a1a1a', color: '#fff', borderRight: '1px solid #333', display: 'flex', flexDirection: 'column' }}>
      {/* Tabs */}
      <div style={{ display: 'flex', borderBottom: '1px solid #333' }}>
        <button 
          onClick={() => setActiveTab('library')}
          style={{ flex: 1, padding: '15px', background: activeTab === 'library' ? '#333' : 'transparent', color: '#fff', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
          <ImageIcon size={18} /> {t('library')}
        </button>
        <button 
          onClick={() => setActiveTab('collections')}
          style={{ flex: 1, padding: '15px', background: activeTab === 'collections' ? '#333' : 'transparent', color: '#fff', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
          <FolderHeart size={18} />
        </button>
        <button 
          onClick={() => setActiveTab('layers')}
          style={{ flex: 1, padding: '15px', background: activeTab === 'layers' ? '#333' : 'transparent', color: '#fff', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
          <Layers size={18} /> {t('visualize')}
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '15px' }}>
        {activeTab === 'collections' ? (
          <Collections />
        ) : activeTab === 'library' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <SearchFilters onSearch={setFilters} />
            
            <div style={{ display: 'flex', gap: '5px' }}>
              <input 
                type="text" 
                placeholder={t('paste_cog_url')} 
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                style={{ flex: 1, padding: '8px', borderRadius: '4px', border: '1px solid #444', background: '#222', color: '#fff' }}
              />
              <button onClick={handleAddImage} style={{ padding: '8px', background: '#3b82f6', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
                <Plus size={18} />
              </button>
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '14px', color: '#888' }}>{t('recent_images')}</h3>
              <button onClick={fetchImages} style={{ background: 'none', border: 'none', color: '#888', cursor: 'pointer' }}>
                <RefreshCw size={14} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {loading ? <div>{t('loading')}</div> : images.map((img) => (
                <div key={img.id} 
                  className="group relative flex bg-[#2a2a2a] rounded-md border border-[#333] overflow-hidden hover:border-[#555] transition-colors"
                >
                  {/* Thumbnail - Click to open detail */}
                  <div 
                    className="w-20 h-20 flex-shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
                    onClick={(e) => openDetail(img, e)}
                  >
                    <ImageThumbnail 
                      src={img.thumbnail_url} 
                      alt={img.title || t('untitled')} 
                      className="w-full h-full"
                    />
                  </div>

                  {/* Content - Click to select on map */}
                  <div 
                    className="flex-1 p-2 cursor-pointer"
                    onClick={() => onSelectImage(img.url)}
                  >
                    <div style={{ fontSize: '14px', fontWeight: 'bold', marginBottom: '4px' }}>{img.title || t('untitled')}</div>
                    <div style={{ fontSize: '11px', color: '#666', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {typeof img.metadata === 'string' ? JSON.parse(img.metadata).sourceName || img.url : (img.metadata as any).sourceName || img.url}
                    </div>
                    <div style={{ fontSize: '10px', color: '#444', marginTop: '4px' }}>{new Date(img.created_at).toLocaleDateString()}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: 'bold' }}>{t('min_max_value')}</label>
              <div style={{ display: 'flex', gap: '10px' }}>
                <input 
                  type="number" 
                  value={vizParams.min} 
                  onChange={(e) => setVizParams({...vizParams, min: Number(e.target.value)})}
                  style={{ width: '100%', padding: '6px', background: '#222', border: '1px solid #444', color: '#fff' }}
                />
                <input 
                  type="number" 
                  value={vizParams.max} 
                  onChange={(e) => setVizParams({...vizParams, max: Number(e.target.value)})}
                  style={{ width: '100%', padding: '6px', background: '#222', border: '1px solid #444', color: '#fff' }}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: 'bold' }}>{t('rgb_bands')}</label>
              <div style={{ display: 'flex', gap: '10px' }}>
                {['R', 'G', 'B'].map((channel, idx) => (
                  <div key={channel} style={{ flex: 1 }}>
                    <div style={{ fontSize: '10px', marginBottom: '4px', textAlign: 'center' }}>{channel}</div>
                    <input 
                      type="number" 
                      min="1"
                      value={vizParams.bands[idx]} 
                      onChange={(e) => {
                        const newBands = [...vizParams.bands];
                        newBands[idx] = Number(e.target.value);
                        setVizParams({...vizParams, bands: newBands});
                      }}
                      style={{ width: '100%', padding: '6px', background: '#222', border: '1px solid #444', color: '#fff', textAlign: 'center' }}
                    />
                  </div>
                ))}
              </div>
            </div>
            
            <div style={{ padding: '10px', background: '#333', borderRadius: '4px', fontSize: '12px', color: '#aaa' }}>
              {t('visual_tip')}
            </div>
          </div>
        )}
      </div>

      <div style={{ borderTop: '1px solid #333', padding: '15px' }}>
        <button 
          onClick={() => navigate('/dashboard')}
          style={{ width: '100%', marginBottom: '10px', padding: '8px', background: 'transparent', color: '#fff', border: '1px solid #444', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
        >
          <LayoutDashboard size={16} /> {t('dashboard')}
        </button>

        {user ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ fontSize: '12px', color: '#888' }}>
              {t('welcome')}, {user.name} ({user.country})
            </div>
            <button onClick={logout} style={{ background: 'none', border: 'none', color: '#ff6b6b', cursor: 'pointer' }} title={t('logout')}>
              <LogOut size={18} />
            </button>
          </div>
        ) : (
          <button onClick={() => navigate('/login')} style={{ width: '100%', padding: '8px', background: '#3b82f6', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
            <LogIn size={16} /> {t('login')}
          </button>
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
