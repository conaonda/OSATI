import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { X, Download, FileJson, FileSpreadsheet, Image as ImageIcon, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  type?: 'image' | 'collection';
  id: number | string;
  name: string;
}

type ExportFormat = 'geotiff' | 'geojson' | 'csv';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export function ExportModal({ isOpen, onClose, type = 'image', id, name }: ExportModalProps) {
  const { t } = useTranslation();
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState<ExportFormat | null>(null);

  const handleExport = async (format: ExportFormat) => {
    setLoading(format);
    try {
      let url: string;
      let filename: string;
      const resource = type === 'collection' ? 'collections' : 'images';

      if (format === 'geotiff') {
        // Direct download - redirect to COG URL
        // Note: Collections might not support direct COG download unless handled by backend as a zip or similar.
        // Assuming individual image download for now or backend handles it.
        url = `${API_URL}/${resource}/${id}/download`;
        filename = `${name || `${type}_${id}`}.tif`;
      } else {
        // Metadata export
        url = `${API_URL}/${resource}/${id}/export?format=${format}`;
        filename = `${name || `${type}_${id}`}.${format === 'geojson' ? 'geojson' : 'csv'}`;
      }

      if (token) {
        url += `${url.includes('?') ? '&' : '?'}token=${token}`;
      }

      // For GeoTIFF, just open the URL (redirects to COG)
      if (format === 'geotiff') {
        window.open(url, '_blank');
        queryClient.invalidateQueries({ queryKey: ['download-history'] });
      } else {
        // For metadata, fetch and download
        const response = await fetch(url);
        if (!response.ok) throw new Error('Export failed');
        
        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(downloadUrl);
        queryClient.invalidateQueries({ queryKey: ['download-history'] });
      }

      onClose();
    } catch (error) {
      console.error('Export failed:', error);
      alert(t('export_failed') || 'Export failed. Please try again.');
    } finally {
      setLoading(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div 
        className="bg-white dark:bg-[#1a1a1a] border border-gray-200 dark:border-[#333] rounded-lg shadow-2xl w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-[#333]">
          <div className="flex items-center gap-2">
            <Download size={20} className="text-blue-400" />
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">{t('export_format') || 'Export Format'}</h2>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-900 dark:hover:text-white rounded hover:bg-gray-100 dark:hover:bg-[#333] transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-3">
          <p className="text-gray-400 text-sm mb-4">
            {t('select_export_format') || 'Select the format you want to export:'}
          </p>

          {/* GeoTIFF Option - Only for individual images */}
          {type === 'image' && (
            <button
              onClick={() => handleExport('geotiff')}
              disabled={loading !== null}
              className="w-full flex items-center gap-4 p-4 bg-gray-50 dark:bg-[#252525] hover:bg-gray-100 dark:hover:bg-[#2a2a2a] border border-gray-200 dark:border-[#333] rounded-lg transition-colors disabled:opacity-50"
            >
              <div className="p-2 bg-green-600/20 rounded-lg">
                {loading === 'geotiff' ? (
                  <Loader2 size={24} className="text-green-400 animate-spin" />
                ) : (
                  <ImageIcon size={24} className="text-green-400" />
                )}
              </div>
              <div className="text-left">
                <div className="font-semibold text-gray-900 dark:text-white">{t('geotiff_image') || 'GeoTIFF Image'}</div>
                <div className="text-sm text-gray-400">{t('geotiff_desc') || 'Original satellite imagery file'}</div>
              </div>
            </button>
          )}

          {/* GeoJSON Option */}
          <button
            onClick={() => handleExport('geojson')}
            disabled={loading !== null}
            className="w-full flex items-center gap-4 p-4 bg-gray-50 dark:bg-[#252525] hover:bg-gray-100 dark:hover:bg-[#2a2a2a] border border-gray-200 dark:border-[#333] rounded-lg transition-colors disabled:opacity-50"
          >
            <div className="p-2 bg-blue-600/20 rounded-lg">
              {loading === 'geojson' ? (
                <Loader2 size={24} className="text-blue-400 animate-spin" />
              ) : (
                <FileJson size={24} className="text-blue-400" />
              )}
            </div>
              <div className="text-left">
                <div className="font-semibold text-gray-900 dark:text-white">{t('geojson')}</div>
                <div className="text-sm text-gray-500 dark:text-gray-400">{t('geojson_desc') || 'Metadata with geometry'}</div>
              </div>
          </button>

          {/* CSV Option */}
          <button
            onClick={() => handleExport('csv')}
            disabled={loading !== null}
            className="w-full flex items-center gap-4 p-4 bg-gray-50 dark:bg-[#252525] hover:bg-gray-100 dark:hover:bg-[#2a2a2a] border border-gray-200 dark:border-[#333] rounded-lg transition-colors disabled:opacity-50"
          >
            <div className="p-2 bg-orange-600/20 rounded-lg">
              {loading === 'csv' ? (
                <Loader2 size={24} className="text-orange-400 animate-spin" />
              ) : (
                <FileSpreadsheet size={24} className="text-orange-400" />
              )}
            </div>
              <div className="text-left">
                <div className="font-semibold text-gray-900 dark:text-white">{t('csv')}</div>
                <div className="text-sm text-gray-500 dark:text-gray-400">{t('csv_desc') || 'Spreadsheet-compatible format'}</div>
              </div>
          </button>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 dark:border-[#333]">
          <button
            onClick={onClose}
            className="w-full py-2 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
          >
            {t('cancel') || 'Cancel'}
          </button>
        </div>
      </div>

      {/* Backdrop click handler */}
      <div className="absolute inset-0 -z-10" onClick={onClose} />
    </div>
  );
}
