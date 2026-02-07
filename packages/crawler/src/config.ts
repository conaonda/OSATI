/**
 * OSATI Crawler - Data Source Configuration
 * 
 * 지원하는 공개 위성 데이터 소스 설정
 */

export interface DataSource {
  id: string;
  name: string;
  description: string;
  stacApi: string;
  collection: string;
  
  // 필터링 옵션
  query?: Record<string, any>;
  limit?: number;
  
  // 에셋 추출 설정
  assetKey: string;           // assets에서 추출할 키 (예: 'visual', 'thumbnail')
  fallbackAssetKeys?: string[]; // 대체 에셋 키
  
  // 메타데이터 설정
  platform: string;           // 위성/플랫폼 이름
  dataType: 'optical' | 'sar' | 'dem' | 'aerial' | 'thermal';
  resolution?: string;        // 해상도 정보
  
  // 수집 주기 (cron 표현식) - 기본: 매시간
  schedule?: string;
  
  // 활성화 여부
  enabled: boolean;
}

/**
 * Earth Search STAC API (Element84/AWS)
 * 인증 불필요, 무료 사용
 */
const EARTH_SEARCH_API = 'https://earth-search.aws.element84.com/v1/search';

/**
 * 지원하는 데이터 소스 목록
 */
export const DATA_SOURCES: DataSource[] = [
  // ============================================
  // Sentinel-2 (광학 이미지)
  // ============================================
  {
    id: 'sentinel-2-l2a',
    name: 'Sentinel-2 Level-2A',
    description: 'ESA Sentinel-2 대기 보정 멀티스펙트럴 이미지 (10m 해상도)',
    stacApi: EARTH_SEARCH_API,
    collection: 'sentinel-2-l2a',
    query: {
      'eo:cloud_cover': { lt: 20 }  // 구름량 20% 미만
    },
    limit: 10,
    assetKey: 'visual',
    fallbackAssetKeys: ['thumbnail', 'overview'],
    platform: 'Sentinel-2',
    dataType: 'optical',
    resolution: '10m',
    enabled: true
  },
  
  // ============================================
  // Sentinel-1 (SAR 레이더)
  // ============================================
  {
    id: 'sentinel-1-grd',
    name: 'Sentinel-1 GRD',
    description: 'ESA Sentinel-1 Ground Range Detected SAR 이미지',
    stacApi: EARTH_SEARCH_API,
    collection: 'sentinel-1-grd',
    query: {},  // SAR는 구름 영향 없음
    limit: 10,
    assetKey: 'vv',  // VV 편파
    fallbackAssetKeys: ['vh', 'thumbnail'],
    platform: 'Sentinel-1',
    dataType: 'sar',
    resolution: '10m',
    enabled: true
  },
  
  // ============================================
  // Landsat Collection 2 (광학 이미지)
  // ============================================
  {
    id: 'landsat-c2-l2',
    name: 'Landsat Collection 2 Level-2',
    description: 'USGS Landsat 8/9 대기 보정 이미지 (30m 해상도)',
    stacApi: EARTH_SEARCH_API,
    collection: 'landsat-c2-l2',
    query: {
      'eo:cloud_cover': { lt: 20 }
    },
    limit: 10,
    assetKey: 'thumbnail',  // Landsat은 visual 없음
    fallbackAssetKeys: ['red', 'green', 'blue'],
    platform: 'Landsat',
    dataType: 'optical',
    resolution: '30m',
    enabled: true
  },
  
  // ============================================
  // Copernicus DEM (수치표고모델)
  // ============================================
  {
    id: 'cop-dem-glo-30',
    name: 'Copernicus DEM GLO-30',
    description: 'Copernicus 전구 수치표고모델 (30m 해상도)',
    stacApi: EARTH_SEARCH_API,
    collection: 'cop-dem-glo-30',
    query: {},
    limit: 5,
    assetKey: 'data',
    fallbackAssetKeys: [],
    platform: 'Copernicus',
    dataType: 'dem',
    resolution: '30m',
    enabled: true
  },
  
  // ============================================
  // NAIP (미국 항공사진)
  // ============================================
  {
    id: 'naip',
    name: 'NAIP',
    description: 'National Agriculture Imagery Program (미국 항공사진, 1m 해상도)',
    stacApi: EARTH_SEARCH_API,
    collection: 'naip',
    query: {},
    limit: 5,
    assetKey: 'image',
    fallbackAssetKeys: ['thumbnail'],
    platform: 'NAIP',
    dataType: 'aerial',
    resolution: '1m',
    enabled: true
  },
  
  // ============================================
  // Sentinel-2 Level-1C (TOA 반사도)
  // ============================================
  {
    id: 'sentinel-2-l1c',
    name: 'Sentinel-2 Level-1C',
    description: 'ESA Sentinel-2 TOA 반사도 이미지 (10m 해상도)',
    stacApi: EARTH_SEARCH_API,
    collection: 'sentinel-2-l1c',
    query: {
      'eo:cloud_cover': { lt: 20 }
    },
    limit: 5,
    assetKey: 'visual',
    fallbackAssetKeys: ['thumbnail', 'overview'],
    platform: 'Sentinel-2',
    dataType: 'optical',
    resolution: '10m',
    enabled: false  // L2A와 중복되므로 기본 비활성화
  }
];

/**
 * 활성화된 데이터 소스만 반환
 */
export function getEnabledSources(): DataSource[] {
  return DATA_SOURCES.filter(source => source.enabled);
}

/**
 * 데이터 소스 ID로 검색
 */
export function getSourceById(id: string): DataSource | undefined {
  return DATA_SOURCES.find(source => source.id === id);
}

/**
 * 데이터 타입별로 필터링
 */
export function getSourcesByType(dataType: DataSource['dataType']): DataSource[] {
  return DATA_SOURCES.filter(source => source.dataType === dataType && source.enabled);
}
