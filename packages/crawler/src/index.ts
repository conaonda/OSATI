/**
 * OSATI Crawler - Multi-Source Satellite Data Harvester
 * 
 * 다양한 공개 위성 데이터 소스에서 이미지를 수집합니다.
 * 
 * 지원 데이터 소스:
 * - Sentinel-2 L2A (광학, 10m)
 * - Sentinel-1 GRD (SAR 레이더, 10m)
 * - Landsat Collection 2 (광학, 30m)
 * - Copernicus DEM (수치표고모델, 30m)
 * - NAIP (미국 항공사진, 1m)
 */

import cron from 'node-cron';
import { getEnabledSources, type DataSource } from './config';

console.log("Starting OSATI Multi-Source Crawler...");

const API_URL = process.env.API_URL || 'http://localhost:3000';

// 수집 통계
interface HarvestStats {
  source: string;
  found: number;
  saved: number;
  failed: number;
  duration: number;
}

/**
 * 단일 데이터 소스에서 이미지 수집
 */
async function harvestSource(source: DataSource): Promise<HarvestStats> {
  const startTime = Date.now();
  const stats: HarvestStats = {
    source: source.id,
    found: 0,
    saved: 0,
    failed: 0,
    duration: 0
  };

  console.log(`\n[${source.id}] Harvesting ${source.name}...`);

  try {
    const response = await fetch(source.stacApi, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        collections: [source.collection],
        limit: source.limit || 10,
        query: source.query || {}
      })
    });

    if (!response.ok) {
      throw new Error(`STAC API Error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json() as { features?: any[] };
    const items = data.features || [];
    stats.found = items.length;

    console.log(`[${source.id}] Found ${items.length} items`);

    for (const item of items) {
      try {
        // 에셋 URL 추출 (우선순위대로 시도)
        const assetUrl = extractAssetUrl(item, source);
        const thumbnailUrl = extractThumbnailUrl(item);
        
        if (!assetUrl) {
          console.log(`[${source.id}] No asset found for ${item.id}`);
          continue;
        }

        // 이미지 메타데이터 구성
        const imagePayload = {
          url: assetUrl,
          type: 'cog',
          title: `${source.platform}: ${item.id}`,
          thumbnail_url: thumbnailUrl,
          metadata: {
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
            stacItemUrl: item.links?.find((l: any) => l.rel === 'self')?.href
          }
        };

        const saveResponse = await fetch(`${API_URL}/images`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(imagePayload)
        });

        if (saveResponse.ok) {
          stats.saved++;
          console.log(`[${source.id}] ✓ Saved: ${item.id}`);
        } else if (saveResponse.status === 409) {
          // 이미 존재하는 이미지 (중복)
          console.log(`[${source.id}] - Duplicate: ${item.id}`);
        } else {
          stats.failed++;
          const errorText = await saveResponse.text();
          console.error(`[${source.id}] ✗ Failed to save ${item.id}: ${errorText}`);
        }
      } catch (err) {
        stats.failed++;
        console.error(`[${source.id}] ✗ Error processing ${item.id}:`, err);
      }
    }
  } catch (error) {
    console.error(`[${source.id}] Harvest Error:`, error);
  }

  stats.duration = Date.now() - startTime;
  return stats;
}

/**
 * STAC 아이템에서 에셋 URL 추출
 */
function extractAssetUrl(item: any, source: DataSource): string | null {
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
function extractThumbnailUrl(item: any): string | undefined {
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
 * 모든 활성화된 데이터 소스에서 수집
 */
async function harvestAll(): Promise<void> {
  const sources = getEnabledSources();
  const startTime = Date.now();
  
  console.log('\n' + '='.repeat(60));
  console.log(`OSATI Harvest Started at ${new Date().toISOString()}`);
  console.log(`Active Sources: ${sources.map(s => s.id).join(', ')}`);
  console.log('='.repeat(60));

  const allStats: HarvestStats[] = [];

  // 순차적으로 각 소스 수집 (API 부하 방지)
  for (const source of sources) {
    const stats = await harvestSource(source);
    allStats.push(stats);
    
    // 소스 간 1초 대기 (rate limiting)
    await sleep(1000);
  }

  // 수집 결과 요약
  const totalDuration = Date.now() - startTime;
  const totalFound = allStats.reduce((sum, s) => sum + s.found, 0);
  const totalSaved = allStats.reduce((sum, s) => sum + s.saved, 0);
  const totalFailed = allStats.reduce((sum, s) => sum + s.failed, 0);

  console.log('\n' + '='.repeat(60));
  console.log('HARVEST SUMMARY');
  console.log('='.repeat(60));
  console.log(`Total Duration: ${(totalDuration / 1000).toFixed(2)}s`);
  console.log(`Total Found: ${totalFound}`);
  console.log(`Total Saved: ${totalSaved}`);
  console.log(`Total Failed: ${totalFailed}`);
  console.log('\nPer Source:');
  
  for (const stats of allStats) {
    console.log(`  ${stats.source}: ${stats.saved}/${stats.found} saved (${stats.duration}ms)`);
  }
  
  console.log('='.repeat(60) + '\n');
}

/**
 * 지연 함수
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ============================================
// 메인 실행
// ============================================

// 시작 시 즉시 수집
harvestAll();

// 매시간 정각에 수집 스케줄링
cron.schedule('0 * * * *', () => {
  console.log(`\nScheduled harvest triggered at ${new Date().toISOString()}`);
  harvestAll();
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nCrawler shutting down...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\nCrawler shutting down...');
  process.exit(0);
});
