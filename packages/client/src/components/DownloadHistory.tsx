import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { Download, RefreshCw } from 'lucide-react';
import { ImageThumbnail } from './ImageThumbnail';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

interface DownloadHistoryItem {
  id: number;
  downloaded_at: string;
  title: string;
  thumbnail_url: string;
  url: string;
}

interface DownloadHistoryProps {
  onSelectImage: (url: string) => void;
}

export function DownloadHistory({ onSelectImage }: DownloadHistoryProps) {
  const { t } = useTranslation();
  const { token } = useAuth();

  const { data: history, isLoading, refetch } = useQuery<DownloadHistoryItem[]>({
    queryKey: ['download-history'],
    queryFn: async () => {
      const res = await fetch(`${API_URL}/images/downloads`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to fetch download history');
      return res.json();
    },
    enabled: !!token
  });

  if (!token) {
    return (
      <div className="p-4 text-center text-gray-400">
        <p>{t('login_to_view_collections')}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-between items-center">
        <h3 className="text-sm text-gray-400 flex items-center gap-2">
          <Download size={14} /> {t('download')} {t('recent_activity') || 'History'}
        </h3>
        <button 
          onClick={() => refetch()} 
          className="text-gray-400 hover:text-white transition-colors"
        >
          <RefreshCw size={14} />
        </button>
      </div>

      <div className="flex flex-col gap-2">
        {isLoading ? (
          <div className="text-sm text-gray-500">{t('loading')}</div>
        ) : history?.length === 0 ? (
          <div className="text-sm text-gray-500 text-center py-4">
            {t('no_results')}
          </div>
        ) : history?.map((item) => (
          <div 
            key={item.id} 
            className="group relative flex bg-white dark:bg-[#2a2a2a] rounded-md border border-gray-200 dark:border-[#333] overflow-hidden hover:border-blue-400 dark:hover:border-[#555] transition-colors cursor-pointer"
            onClick={() => onSelectImage(item.url)}
          >
            <div className="w-16 h-16 flex-shrink-0">
              <ImageThumbnail 
                src={item.thumbnail_url} 
                alt={item.title || t('untitled')} 
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1 p-2 overflow-hidden">
              <div className="text-xs font-bold truncate mb-1 text-gray-900 dark:text-white">
                {item.title || t('untitled')}
              </div>
              <div className="text-[10px] text-gray-500">
                {new Date(item.downloaded_at).toLocaleString()}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
