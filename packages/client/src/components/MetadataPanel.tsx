import { ImageMetadata } from '../types/image';
import { 
  formatDateTime, 
  formatCoordinates, 
  formatPercentage, 
  formatDegrees,
  formatResolution 
} from '../utils/formatters';
import { Calendar, Globe, Ruler, Cloud, Sun, Radio, Eye } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface MetadataPanelProps {
  metadata: ImageMetadata;
}

export function MetadataPanel({ metadata }: MetadataPanelProps) {
  const { t } = useTranslation();

  return (
    <div className="space-y-6 text-sm">
      {/* Basic Info */}
      <section>
        <h3 className="text-gray-500 dark:text-gray-400 dark:text-gray-400 font-bold mb-3 flex items-center gap-2">
          <Eye size={16} /> {t('basic_info') || 'Basic Information'}
        </h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="text-gray-500 dark:text-gray-400 text-xs">{t('source') || 'Source'}</div>
            <div className="font-medium">{metadata.sourceName || metadata.sourceId}</div>
          </div>
          <div>
            <div className="text-gray-500 dark:text-gray-400 text-xs">{t('data_type') || 'Data Type'}</div>
            <div className="font-medium capitalize">{metadata.dataType}</div>
          </div>
          <div>
            <div className="text-gray-500 dark:text-gray-400 text-xs flex items-center gap-1">
              <Ruler size={10} /> {t('resolution') || 'Resolution'}
            </div>
            <div className="font-medium">{formatResolution(metadata.resolution)}</div>
          </div>
        </div>
      </section>

      {/* Temporal */}
      <section>
        <h3 className="text-gray-500 dark:text-gray-400 dark:text-gray-400 font-bold mb-3 flex items-center gap-2">
          <Calendar size={16} /> {t('temporal') || 'Temporal'}
        </h3>
        <div>
          <div className="text-gray-500 dark:text-gray-400 text-xs">{t('acquisition_date') || 'Acquisition Date'}</div>
          <div className="font-medium">{formatDateTime(metadata.datetime)}</div>
        </div>
      </section>

      {/* Spatial */}
      <section>
        <h3 className="text-gray-500 dark:text-gray-400 dark:text-gray-400 font-bold mb-3 flex items-center gap-2">
          <Globe size={16} /> {t('spatial') || 'Spatial'}
        </h3>
        <div className="space-y-2">
          <div>
            <div className="text-gray-500 dark:text-gray-400 text-xs">{t('center_coordinates') || 'Center Coordinates'}</div>
            {/* Calculate center from bbox roughly */}
            <div className="font-medium">
              {formatCoordinates([
                (metadata.bbox[0] + metadata.bbox[2]) / 2, 
                (metadata.bbox[1] + metadata.bbox[3]) / 2
              ])}
            </div>
          </div>
          <div>
            <div className="text-gray-500 dark:text-gray-400 text-xs">{t('bounding_box') || 'Bounding Box'}</div>
            <div className="font-mono text-xs text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-[#222] p-2 rounded mt-1">
              [{metadata.bbox.map(n => n.toFixed(4)).join(', ')}]
            </div>

          </div>
        </div>
      </section>

      {/* Optical Specific */}
      {metadata.dataType === 'optical' && (
        <section>
          <h3 className="text-green-400 font-bold mb-3 flex items-center gap-2">
            <Sun size={16} /> {t('optical_properties') || 'Optical Properties'}
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-gray-500 dark:text-gray-400 text-xs flex items-center gap-1">
                <Cloud size={10} /> {t('cloud_cover') || 'Cloud Cover'}
              </div>
              <div className="font-medium">{formatPercentage(metadata.cloudCover)}</div>
            </div>
            <div>
              <div className="text-gray-500 dark:text-gray-400 text-xs">{t('sun_azimuth') || 'Sun Azimuth'}</div>
              <div className="font-medium">{formatDegrees(metadata.sunAzimuth)}</div>
            </div>
            <div>
              <div className="text-gray-500 dark:text-gray-400 text-xs">{t('sun_elevation') || 'Sun Elevation'}</div>
              <div className="font-medium">{formatDegrees(metadata.sunElevation)}</div>
            </div>
          </div>
        </section>
      )}

      {/* SAR Specific */}
      {metadata.dataType === 'sar' && (
        <section>
          <h3 className="text-purple-400 font-bold mb-3 flex items-center gap-2">
            <Radio size={16} /> {t('sar_properties') || 'SAR Properties'}
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-gray-500 dark:text-gray-400 text-xs">{t('polarization') || 'Polarization'}</div>
              <div className="font-medium">{metadata.polarization || '-'}</div>
            </div>
            <div>
              <div className="text-gray-500 dark:text-gray-400 text-xs">{t('orbit_state') || 'Orbit State'}</div>
              <div className="font-medium">{metadata.orbitState || '-'}</div>
            </div>
            <div>
              <div className="text-gray-500 dark:text-gray-400 text-xs">{t('relative_orbit') || 'Relative Orbit'}</div>
              <div className="font-medium">{metadata.relativeOrbit || '-'}</div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
