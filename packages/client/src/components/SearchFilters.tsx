import { useState, useEffect, useRef, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { Search, Calendar, Cloud, Satellite, ArrowUpDown, ChevronDown, ChevronUp } from 'lucide-react';
import { useShortcuts } from '../context/ShortcutContext';


const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

interface DataSource {
  id: string;
  name: string;
  dataType: string;
  platform: string;
}

interface SearchFiltersProps {
  onSearch: (filters: FilterState) => void;
}

export interface FilterState {
  q?: string;
  dateRange?: { start: string; end: string };
  cloudCover?: number;
  sources?: string[];
  sortBy?: string;
  sortOrder?: string;
}

export function SearchFilters({ onSearch }: SearchFiltersProps) {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const shortcuts = useMemo(() => [
    {
      id: 'focus-search',
      keys: ['/'],
      action: () => searchInputRef.current?.focus(),
      description: 'focus_search', // Use i18n key directly
    }
  ], []);

  useShortcuts(shortcuts);

  // Initialize state from URL params

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [dateRange, setDateRange] = useState({ 
    start: searchParams.get('start_date') || '', 
    end: searchParams.get('end_date') || '' 
  });
  const [cloudCover, setCloudCover] = useState(
    searchParams.has('max_cloud_cover') ? Number(searchParams.get('max_cloud_cover')) : 100
  );
  
  // 데이터 소스 관련 상태
  const [availableSources, setAvailableSources] = useState<DataSource[]>([]);
  const [selectedSources, setSelectedSources] = useState<string[]>(
    searchParams.get('source') ? searchParams.get('source')!.split(',') : []
  );
  
  // 정렬 관련 상태
  const [sortBy, setSortBy] = useState<string>(searchParams.get('sort_by') || 'datetime');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>(
    (searchParams.get('sort_order') as 'asc' | 'desc') || 'desc'
  );

  const [isExpanded, setIsExpanded] = useState(false);
  const [loadingSources, setLoadingSources] = useState(false);

  // Trigger initial search if URL params exist
  useEffect(() => {
    const hasParams = Array.from(searchParams.keys()).length > 0;
    if (hasParams) {
      onSearch({
        q: searchParams.get('q') || '',
        dateRange: { 
          start: searchParams.get('start_date') || '', 
          end: searchParams.get('end_date') || '' 
        },
        cloudCover: searchParams.has('max_cloud_cover') ? Number(searchParams.get('max_cloud_cover')) : 100,
        sources: searchParams.get('source') ? searchParams.get('source')!.split(',') : undefined,
        sortBy: searchParams.get('sort_by') || 'datetime',
        sortOrder: (searchParams.get('sort_order') as 'asc' | 'desc') || 'desc'
      });
      if (searchParams.has('start_date') || searchParams.has('max_cloud_cover') || searchParams.has('source')) {
        setIsExpanded(true); // Open panel if advanced filters are active
      }
    }
  }, [onSearch, searchParams]); // Run once on mount or when params change

  // 데이터 소스 목록 불러오기
  useEffect(() => {
    const fetchSources = async () => {
      setLoadingSources(true);
      try {
        const res = await fetch(`${API_URL}/images/sources`);
        if (res.ok) {
          const data = await res.json();
          setAvailableSources(data);
        }
      } catch (e) {
        console.error('Failed to fetch sources:', e);
      } finally {
        setLoadingSources(false);
      }
    };
    fetchSources();
  }, []);

  // 소스 선택 토글
  const toggleSource = (sourceId: string) => {
    setSelectedSources(prev => 
      prev.includes(sourceId) 
        ? prev.filter(id => id !== sourceId)
        : [...prev, sourceId]
    );
  };

  // 전체 선택/해제
  const toggleAllSources = () => {
    if (selectedSources.length === availableSources.length) {
      setSelectedSources([]);
    } else {
      setSelectedSources(availableSources.map(s => s.id));
    }
  };

  const handleSearch = () => {
    // Update URL params
    const params = new URLSearchParams(searchParams);
    if (q) params.set('q', q); else params.delete('q');
    if (dateRange.start) params.set('start_date', dateRange.start); else params.delete('start_date');
    if (dateRange.end) params.set('end_date', dateRange.end); else params.delete('end_date');
    if (cloudCover < 100) params.set('max_cloud_cover', String(cloudCover)); else params.delete('max_cloud_cover');
    if (selectedSources.length > 0) params.set('source', selectedSources.join(',')); else params.delete('source');
    params.set('sort_by', sortBy);
    params.set('sort_order', sortOrder);
    
    setSearchParams(params);

    onSearch({
      q,
      dateRange,
      cloudCover,
      sources: selectedSources.length > 0 ? selectedSources : undefined,
      sortBy,
      sortOrder
    });
  };

  const handleReset = () => {
    setQ('');
    setDateRange({ start: '', end: '' });
    setCloudCover(100);
    setSelectedSources([]);
    setSortBy('datetime');
    setSortOrder('desc');
    setSearchParams({}); // Clear URL params
    onSearch({});
  };

  // 데이터 타입별 아이콘/색상
  const getDataTypeStyle = (dataType: string) => {
    switch (dataType) {
      case 'optical': return 'bg-green-900/50 border-green-700';
      case 'sar': return 'bg-purple-900/50 border-purple-700';
      case 'dem': return 'bg-orange-900/50 border-orange-700';
      case 'aerial': return 'bg-blue-900/50 border-blue-700';
      default: return 'bg-gray-900/50 border-gray-700';
    }
  };

  return (
    <div className="bg-white dark:bg-[#1a1a1a] border-b border-gray-200 dark:border-[#333] p-4 text-gray-900 dark:text-white transition-colors">
      {/* Search Input Area */}
      <div className="flex gap-2 mb-3">
        <input 
          ref={searchInputRef}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          placeholder={t('search_placeholder')}
          className="flex-1 bg-gray-100 dark:bg-[#222] border border-gray-200 dark:border-[#444] rounded px-3 py-1.5 text-sm text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition-colors"
        />


        <button 
          onClick={handleSearch}
          className="bg-blue-600 px-3 rounded text-white hover:bg-blue-500 transition-colors"
          title={t('search')}
        >
          <Search size={16} />
        </button>
      </div>

      <div className="flex items-center gap-2 mb-2">
        <button 
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors uppercase tracking-wide"
        >
          {t('filters')}
          {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>

      {isExpanded && (
        <div className="space-y-4 mt-4 animate-in slide-in-from-top-2 duration-200">
          {/* Date Range */}
          <div>
            <label className="flex items-center gap-2 text-xs font-bold text-gray-500 dark:text-gray-400 mb-2">
              <Calendar size={14} /> {t('date_range')}
            </label>
            <div className="flex gap-2">
              <input 
                type="date" 
                value={dateRange.start}
                onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
                className="flex-1 bg-gray-100 dark:bg-[#222] border border-gray-200 dark:border-[#444] rounded p-2 text-sm text-gray-900 dark:text-white"
              />
              <input 
                type="date" 
                value={dateRange.end}
                onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
                className="flex-1 bg-gray-100 dark:bg-[#222] border border-gray-200 dark:border-[#444] rounded p-2 text-sm text-gray-900 dark:text-white"
              />
            </div>

          </div>

          {/* Cloud Cover */}
          <div>
            <label className="flex items-center gap-2 text-xs font-bold text-gray-500 dark:text-gray-400 mb-2">
              <Cloud size={14} /> {t('max_cloud_cover')}: {cloudCover}%
            </label>
            <input 
              type="range" 
              min="0" 
              max="100" 
              value={cloudCover}
              onChange={(e) => setCloudCover(Number(e.target.value))}
              className="w-full accent-blue-500"
            />
          </div>

          {/* Data Sources */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="flex items-center gap-2 text-xs font-bold text-gray-500 dark:text-gray-400">
                <Satellite size={14} /> {t('data_sources')}
              </label>
              {availableSources.length > 0 && (
                <button 
                  onClick={toggleAllSources}
                  className="text-xs text-blue-400 hover:text-blue-300"
                >
                  {selectedSources.length === availableSources.length ? t('deselect_all') : t('select_all')}
                </button>
              )}
            </div>
            
            {loadingSources ? (
              <div className="text-xs text-gray-500">{t('loading')}...</div>
            ) : availableSources.length === 0 ? (
              <div className="text-xs text-gray-500">{t('no_sources_available')}</div>
            ) : (
              <div className="grid grid-cols-1 gap-1.5">
                {availableSources.map(source => (
                  <label 
                    key={source.id}
          className={`flex items-center gap-2 p-2 rounded border cursor-pointer transition-colors ${
            selectedSources.includes(source.id) 
              ? getDataTypeStyle(source.dataType)
              : 'bg-gray-100 dark:bg-[#222] border-gray-200 dark:border-[#444] hover:border-gray-300 dark:hover:border-[#555]'
          }`}
                  >
                    <input 
                      type="checkbox"
                      checked={selectedSources.includes(source.id)}
                      onChange={() => toggleSource(source.id)}
                      className="accent-blue-500"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium truncate">{source.name || source.platform}</div>
                      <div className="text-[10px] text-gray-500">{source.dataType}</div>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Sort Options */}
          <div>
            <label className="flex items-center gap-2 text-xs font-bold text-gray-500 dark:text-gray-400 mb-2">
              <ArrowUpDown size={14} /> {t('sort_by')}
            </label>
            <div className="flex gap-2">
              <select 
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="flex-1 bg-gray-100 dark:bg-[#222] border border-gray-200 dark:border-[#444] rounded p-2 text-sm text-gray-900 dark:text-white"
              >
                <option value="datetime">{t('capture_date')}</option>
                <option value="cloudCover">{t('cloud_cover')}</option>
                <option value="created_at">{t('added_date')}</option>
              </select>
              <button
                onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                className={`px-3 py-2 bg-gray-100 dark:bg-[#222] border border-gray-200 dark:border-[#444] rounded text-sm hover:border-gray-400 dark:hover:border-[#555] ${
                  sortOrder === 'asc' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-900 dark:text-white'
                }`}
                title={sortOrder === 'asc' ? t('ascending') : t('descending')}
              >
                {sortOrder === 'asc' ? '↑' : '↓'}
              </button>
            </div>

          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-2 pt-2 border-t border-gray-200 dark:border-[#333]">
            <button 
              onClick={handleReset}
              className="px-3 py-1.5 text-xs text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
            >
              {t('reset')}
            </button>
            <button 
              onClick={handleSearch}
              className="px-4 py-1.5 bg-blue-600 text-white rounded text-xs font-bold hover:bg-blue-500"
            >
              {t('apply_filters')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
