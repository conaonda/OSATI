import { useState, useEffect } from 'react';
import { ImageOff, Loader2 } from 'lucide-react';

interface ImageThumbnailProps {
  src?: string;
  alt: string;
  className?: string;
}

export function ImageThumbnail({ src, alt, className = '' }: ImageThumbnailProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError(false);
  }, [src]);

  if (!src || error) {
    return (
      <div className={`flex items-center justify-center bg-[#2a2a2a] text-gray-500 ${className}`}>
        <ImageOff size={24} />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#2a2a2a] ${className}`}>
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center text-gray-500">
          <Loader2 size={24} className="animate-spin" />
        </div>
      )}
      <img
        src={src}
        alt={alt}
        className={`w-full h-full object-cover transition-opacity duration-300 ${
          loading ? 'opacity-0' : 'opacity-100'
        }`}
        onLoad={() => setLoading(false)}
        onError={() => {
          setLoading(false);
          setError(true);
        }}
      />
    </div>
  );
}
