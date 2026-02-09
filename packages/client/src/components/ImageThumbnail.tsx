import { useState } from 'react';
import { ImageOff, Loader2, Eye } from 'lucide-react';
// @ts-ignore
import { LazyLoadImage } from 'react-lazy-load-image-component';
import { useTranslation } from 'react-i18next';

interface ImageThumbnailProps {
  src?: string;
  alt: string;
  className?: string;
  onViewDetail?: () => void;
}

export function ImageThumbnail({ src, alt, className = '', onViewDetail }: ImageThumbnailProps) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [prevSrc, setPrevSrc] = useState(src);

  if (src !== prevSrc) {
    setPrevSrc(src);
    setLoading(true);
    setError(false);
  }

  const renderContent = () => {
    if (!src || error) {
      return (
        <div className="flex items-center justify-center bg-gray-100 dark:bg-[#2a2a2a] text-gray-400 dark:text-gray-500 w-full h-full">
          <ImageOff size={24} />
        </div>
      );
    }

    return (
      <>
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center text-gray-400 dark:text-gray-500 z-10">
            <Loader2 size={24} className="animate-spin" />
          </div>
        )}
        <LazyLoadImage
          src={src}
          alt={alt}
          effect="opacity"
          placeholder={<div className="w-full h-full bg-gray-100 dark:bg-[#2a2a2a]" />}
          className={`w-full h-full object-cover transition-opacity duration-300 ${
            loading ? 'opacity-0' : 'opacity-100'
          }`}
          onLoad={() => setLoading(false)}
          onError={() => {
            setLoading(false);
            setError(true);
          }}
        />
      </>
    );
  };

  return (
    <div className={`relative overflow-hidden bg-gray-100 dark:bg-[#2a2a2a] group ${className}`}>
      {renderContent()}
      
      {/* Detail Overlay - Always show on hover if callback provided */}
      {onViewDetail && (
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center z-20">
          <button 
            className="p-2 bg-white/20 hover:bg-white/40 rounded-md text-white text-[11px] flex items-center gap-1.5 backdrop-blur-md transition-all transform translate-y-2 group-hover:translate-y-0 shadow-lg border border-white/10"
            onClick={(e) => {
              e.stopPropagation();
              onViewDetail();
            }}
          >
            <div className="flex items-center gap-1.5">
              <Eye size={14} />
              <span className="font-medium">{t('view_details')}</span>
            </div>
          </button>
        </div>
      )}
    </div>
  );
}

