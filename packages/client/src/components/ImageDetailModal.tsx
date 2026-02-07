import { useEffect, useState } from 'react';
import { X, Copy, Check, MapPin, Download, ExternalLink } from 'lucide-react';
import { Image, ImageMetadata } from '../types/image';
import { ImageThumbnail } from './ImageThumbnail';
import { MetadataPanel } from './MetadataPanel';
import { ExportModal } from './ExportModal';
import { useTranslation } from 'react-i18next';

interface ImageDetailModalProps {
  image: Image | null;
  isOpen: boolean;
  onClose: () => void;
  onViewOnMap: (url: string) => void;
}

export function ImageDetailModal({ image, isOpen, onClose, onViewOnMap }: ImageDetailModalProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);

  // Parse metadata if it's a string
  const metadata: ImageMetadata | null = image 
    ? (typeof image.metadata === 'string' ? JSON.parse(image.metadata) : image.metadata) 
    : null;

  const sourceUrl = metadata ? (
    (metadata as any).landing_page || 
    (metadata as any).original_url || 
    (metadata as any).provider_url ||
    (metadata as any).asset_url
  ) : null;

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  const handleCopy = async () => {
    if (!metadata) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(metadata, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy', err);
    }
  };

  const handleView = () => {
    if (image?.url) {
      onViewOnMap(image.url);
      onClose();
    }
  };

  if (!isOpen || !image || !metadata) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div 
        className="bg-[#1a1a1a] border border-[#333] rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col md:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left: Image Preview */}
        <div className="md:w-2/5 bg-black flex flex-col border-b md:border-b-0 md:border-r border-[#333]">
          <div className="relative flex-1 min-h-[200px]">
            <ImageThumbnail 
              src={image.thumbnail_url} 
              alt={image.title || t('untitled')} 
              className="absolute inset-0 h-full w-full"
            />
          </div>
          <div className="p-4 bg-[#222] border-t border-[#333] space-y-2">
            <button 
              onClick={handleView}
              className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white py-2 rounded font-bold transition-colors"
            >
              <MapPin size={18} /> {t('view_on_map')}
            </button>
            <button 
              onClick={() => setShowExportModal(true)}
              className="w-full flex items-center justify-center gap-2 bg-green-600 hover:bg-green-500 text-white py-2 rounded font-bold transition-colors"
            >
              <Download size={18} /> {t('download')}
            </button>

            {sourceUrl && (
              <a 
                href={sourceUrl} 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 bg-[#333] hover:bg-[#444] text-white py-2 rounded font-bold transition-colors"
              >
                <ExternalLink size={18} /> {t('original_source')}
              </a>
            )}
          </div>
        </div>

        {/* Right: Metadata */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-[#333]">
            <h2 className="text-xl font-bold text-white truncate pr-4">{image.title}</h2>
            <div className="flex items-center gap-2">
              <button 
                onClick={handleCopy}
                className="p-2 text-gray-400 hover:text-white rounded hover:bg-[#333] transition-colors"
                title={t('copy_metadata')}
              >
                {copied ? <Check size={20} className="text-green-500" /> : <Copy size={20} />}
              </button>
              <button 
                onClick={onClose}
                className="p-2 text-gray-400 hover:text-white rounded hover:bg-[#333] transition-colors"
              >
                <X size={24} />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            <MetadataPanel metadata={metadata} />
          </div>
        </div>
      </div>
      
      {/* Backdrop click handler */}
      <div className="absolute inset-0 -z-10" onClick={onClose} />

      {/* Export Modal */}
      {image && (
        <ExportModal
          isOpen={showExportModal}
          onClose={() => setShowExportModal(false)}
          type="image"
          id={image.id}
          name={image.title}
        />
      )}
    </div>
  );
}
