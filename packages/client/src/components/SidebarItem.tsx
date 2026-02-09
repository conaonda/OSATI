import React from 'react';
import { useTranslation } from 'react-i18next';
import { Image } from '../types/image';
import { ImageThumbnail } from './ImageThumbnail';

interface SidebarItemProps {
  virtualItem: any;
  img: Image;
  onSelectImage: (url: string, id?: number) => void;
  openDetail: (img: Image, e?: React.MouseEvent) => void;
  measureElement: (el: HTMLElement | null) => void;
}

export const SidebarItem = React.memo(({ 
  virtualItem, 
  img, 
  onSelectImage, 
  openDetail, 
  measureElement 
}: SidebarItemProps) => {
  const { t } = useTranslation();

  return (
    <div
      data-index={virtualItem.index}
      ref={measureElement}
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
});

SidebarItem.displayName = 'SidebarItem';
