import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Search, Calendar, Cloud, X } from 'lucide-react';

interface SearchFiltersProps {
  onSearch: (filters: any) => void;
}

export function SearchFilters({ onSearch }: SearchFiltersProps) {
  const { t } = useTranslation();
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [cloudCover, setCloudCover] = useState(10);
  const [isExpanded, setIsExpanded] = useState(false);

  const handleSearch = () => {
    onSearch({
      dateRange,
      cloudCover
    });
  };

  return (
    <div className="bg-[#1a1a1a] border-b border-[#333] p-4 text-white">
      <div className="flex items-center gap-2 mb-2">
        <button 
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center gap-2 text-sm text-gray-300 hover:text-white"
        >
          <Search size={16} />
          {t('Advanced Search')}
        </button>
      </div>

      {isExpanded && (
        <div className="space-y-4 mt-4 animate-in slide-in-from-top-2 duration-200">
          {/* Date Range */}
          <div>
            <label className="flex items-center gap-2 text-xs font-bold text-gray-400 mb-2">
              <Calendar size={14} /> Date Range
            </label>
            <div className="flex gap-2">
              <input 
                type="date" 
                value={dateRange.start}
                onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
                className="flex-1 bg-[#222] border border-[#444] rounded p-2 text-sm text-white"
              />
              <input 
                type="date" 
                value={dateRange.end}
                onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
                className="flex-1 bg-[#222] border border-[#444] rounded p-2 text-sm text-white"
              />
            </div>
          </div>

          {/* Cloud Cover */}
          <div>
            <label className="flex items-center gap-2 text-xs font-bold text-gray-400 mb-2">
              <Cloud size={14} /> Max Cloud Cover: {cloudCover}%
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

          <div className="flex justify-end gap-2 pt-2">
            <button 
              onClick={() => {
                setDateRange({ start: '', end: '' });
                setCloudCover(10);
                onSearch({});
              }}
              className="px-3 py-1.5 text-xs text-gray-400 hover:text-white"
            >
              Reset
            </button>
            <button 
              onClick={handleSearch}
              className="px-4 py-1.5 bg-blue-600 text-white rounded text-xs font-bold hover:bg-blue-500"
            >
              Apply Filters
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
