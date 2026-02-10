import { type DataSource } from '../config';
import { validateImageMetadata } from '../../../server/src/utils/validation';

/**
 * STAC 아이템에서 에셋 URL 추출
 */
export function extractAssetUrl(item: any, source: DataSource): string | null {
  const assets = item.assets;
  if (!assets) return null;

  // 우선순위 키 목록
  const keysToTry = [source.assetKey, ...(source.fallbackAssetKeys || [])];

  for (const key of keysToTry) {
    if (assets[key]?.href) {
      return assets[key].href;
    }
  }

  // 모든 키 실패 시, 첫 번째 사용 가능한 에셋 반환
  const availableAssets = Object.keys(assets);
  for (const key of availableAssets) {
    if (assets[key]?.href && assets[key]?.type?.includes('tiff')) {
      return assets[key].href;
    }
  }

  return null;
}

/**
 * STAC 아이템에서 썸네일 URL 추출
 */
export function extractThumbnailUrl(item: any): string | undefined {
  const assets = item.assets || {};
  // Common keys for thumbnails
  const keys = ['thumbnail', 'overview', 'preview', 'visual'];
  
  for (const key of keys) {
    if (assets[key]?.href) {
      return assets[key].href;
    }
  }
  return undefined;
}

/**
 * STAC 아이템을 이미지 페이로드로 변환하고 유효성 검사 수행
 */
export function prepareImagePayload(item: any, source: DataSource) {
  const assetUrl = extractAssetUrl(item, source);
  const thumbnailUrl = extractThumbnailUrl(item);

  if (!assetUrl) return null;

  const metadata = {
    // 기본 공간 정보
    geometry: item.geometry,
    bbox: item.bbox,
    
    // 시간 정보
    datetime: item.properties?.datetime,
    
    // 플랫폼/센서 정보
    platform: item.properties?.platform || source.platform,
    instruments: item.properties?.instruments,
    constellation: item.properties?.constellation,
    
    // 데이터 소스 정보
    sourceId: source.id,
    sourceName: source.name,
    dataType: source.dataType,
    resolution: source.resolution,
    collection: source.collection,
    
    // 광학 이미지 전용
    ...(source.dataType === 'optical' && {
      cloudCover: item.properties?.['eo:cloud_cover'],
      sunAzimuth: item.properties?.['view:sun_azimuth'],
      sunElevation: item.properties?.['view:sun_elevation']
    }),
    
    // SAR 이미지 전용
    ...(source.dataType === 'sar' && {
      polarization: item.properties?.['sar:polarizations'],
      orbitState: item.properties?.['sat:orbit_state'],
      relativeOrbit: item.properties?.['sat:relative_orbit']
    }),
    
    // 원본 STAC 아이템 링크
    stacItemUrl: item.links?.find((l: any) => l.rel === 'self')?.href,
    
    // Add ID to metadata for validation if needed (validateImageMetadata checks metadata.id or metadata.title)
    id: item.id
  };

  const validation = validateImageMetadata(metadata, thumbnailUrl, assetUrl);
  
  if (!validation.isValid) {
    console.log(`[${source.id}] ⚠️ Validation failed for ${item.id}: ${validation.errors.join(', ')}`);
  }

  return {
    url: assetUrl,
    type: 'cog',
    title: `${source.platform}: ${item.id}`,
    thumbnail_url: thumbnailUrl,
    metadata,
    is_valid: validation.isValid ? 1 : 0
  };
}
