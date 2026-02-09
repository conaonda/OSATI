# 지도 시각화 (Map Visualization)

> **버전**: 0.10.0  
> **위치**: `packages/client/src/components/MapComponent.tsx`  
> **의존성**: OpenLayers 9, ol-geotiff, proj4

## 개요

OSATI의 지도 시각화 컴포넌트는 OpenLayers를 기반으로 위성 이미지를 브라우저에서 렌더링합니다.
COG(Cloud Optimized GeoTIFF)를 직접 스트리밍하여 효율적으로 대용량 위성 영상을 표시합니다.

## 아키텍처

```
┌─────────────────────────────────────────────────────────────────────┐
│                       MapComponent                                   │
│                                                                      │
│  ┌─────────────┐   ┌─────────────┐   ┌─────────────┐               │
│  │  Base Map   │   │  Footprint  │   │  COG Layer  │               │
│  │    (OSM)    │   │   Layer     │   │  (GeoTIFF)  │               │
│  └─────────────┘   └─────────────┘   └─────────────┘               │
│        │                 │                  │                       │
│        ▼                 ▼                  ▼                       │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │                    OpenLayers Map                            │   │
│  │                  Projection: EPSG:3857                       │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                              │                                      │
└──────────────────────────────┼──────────────────────────────────────┘
                               │
                               ▼
              ┌───────────────────────────────┐
              │    Remote COG Sources         │
              │  - Sentinel-2 (EPSG:326xx)    │
              │  - Landsat (EPSG:326xx)       │
              │  - Various UTM projections    │
              └───────────────────────────────┘
```

## 좌표계 변환 (v0.3.0 수정)

### 문제점 (v0.2.0)

이미지 선택 시 지도가 영상 위치와 다른 곳으로 이동하는 버그가 있었습니다.

**원인**: GeoTIFF 소스의 네이티브 CRS(예: UTM EPSG:326xx)를 맵 CRS(EPSG:3857)로 변환하지 않고 직접 사용

```typescript
// v0.2.0 - 버그 있는 코드
source.getView().then((viewConfig) => {
  // viewConfig.extent는 UTM 좌표 (예: [300000, 5000000, 400000, 5100000])
  // 이를 EPSG:3857로 해석하면 완전히 다른 위치가 됨
  mapInstance.current?.getView().fit(viewConfig.extent!, { padding: [50, 50, 50, 50] });
});
```

### 해결 방법 (v0.3.0)

`ol/proj.transformExtent`를 사용하여 소스 좌표계에서 맵 좌표계로 extent를 변환합니다.

```typescript
import { transformExtent } from 'ol/proj';

// v0.3.0 - 수정된 코드
source.getView().then((viewConfig) => {
  if (!mapInstance.current || !viewConfig.extent) return;
  
  const sourceProjection = viewConfig.projection;
  const mapProjection = mapInstance.current.getView().getProjection();
  
  let extentToFit = viewConfig.extent;
  
  // 좌표계가 다르면 변환
  if (sourceProjection && sourceProjection !== mapProjection.getCode()) {
    try {
      extentToFit = transformExtent(
        viewConfig.extent,
        sourceProjection,
        mapProjection
      );
      console.log(`Transformed extent from ${sourceProjection} to ${mapProjection.getCode()}`);
    } catch (e) {
      console.warn('Failed to transform extent, using original:', e);
    }
  }
  
  mapInstance.current.getView().fit(extentToFit, { 
    padding: [50, 50, 50, 50],
    duration: 500
  });
});
```

## 좌표계 설정

### proj4 등록

OpenLayers에 proj4를 등록하여 다양한 좌표계를 지원합니다:

```typescript
import proj4 from 'proj4';
import { register } from 'ol/proj/proj4';
import { setEPSGLookup } from 'ol/proj/proj4';

// proj4를 OpenLayers에 등록
register(proj4);

// EPSG 코드 동적 조회 (epsg.io 사용)
setEPSGLookup(async (code) => {
  try {
    const response = await fetch(`https://epsg.io/${code}.proj4`);
    if (!response.ok) throw new Error(`Failed to fetch projection for ${code}`);
    const proj4def = await response.text();
    proj4.defs(`EPSG:${code}`, proj4def);
    register(proj4);
    return `EPSG:${code}`;
  } catch (e) {
    console.error('EPSG Lookup failed:', e);
    return null;
  }
});
```

### 지원 좌표계

| 좌표계 | 용도 | 설명 |
|--------|------|------|
| EPSG:3857 | 맵 기본 좌표계 | Web Mercator (Google Maps, OSM) |
| EPSG:4326 | Footprint 좌표 | WGS84 경위도 |
| EPSG:326xx | Sentinel-2, Landsat | UTM 투영 (동적 로드) |

## 레이어 구조

### 1. Base Map Layer (OSM)

```typescript
new TileLayer({ source: new OSM() })
```

### 2. Footprint Layer (Vector)

이미지 경계를 지도에 표시합니다:

```typescript
const vectorSource = new VectorSource();
const footprintLayer = new VectorLayer({
  source: vectorSource,
  style: new Style({
    stroke: new Stroke({ color: '#3b82f6', width: 2 }),
    fill: new Fill({ color: 'rgba(59, 130, 246, 0.1)' })
  }),
  minZoom: 10  // 줌 레벨 10 이상에서만 표시
});
```

### 3. Cluster Layer

저배율에서 이미지 개수를 클러스터로 표시:

```typescript
const clusterSource = new Cluster({
  distance: 40,
  source: vectorSource
});

const clusterLayer = new VectorLayer({
  source: clusterSource,
  maxZoom: 10  // 줌 레벨 10 미만에서만 표시
});
```

### 4. COG Layer (GeoTIFF)

선택된 위성 이미지를 WebGLTile 레이어로 오버레이합니다. GPU를 사용하여 실시간 스타일링을 수행합니다.

```typescript
const source = new GeoTIFF({
  sources: [{ url: cogUrl }],
  normalize: true
});

const layer = new TileLayer({
  source: source,
  zIndex: 100
});
```

### 5. Annotation Layer (Vector)

사용자가 그린 주석과 라벨을 표시합니다:

```typescript
const annotationsLayer = new VectorLayer({
  source: annotationsSource,
  style: (feature) => new Style({
    text: new Text({
      text: feature.get('label'),
      font: 'bold 14px sans-serif',
      fill: new Fill({ color: '#fff' }),
      stroke: new Stroke({ color: '#000', width: 3 })
    })
  })
});
```

## 고급 분석 시각화 (v0.9/v0.10)

### 1. 실시간 NDVI 분석
GPU 가속을 이용해 Band 4(Red)와 Band 8(NIR)을 실시간 연산하여 시각화합니다.

```typescript
style = {
  color: [
    'interpolate', ['linear'],
    ['/', ['-', ['band', 4], ['band', 1]], ['+', ['band', 4], ['band', 1]]],
    -1, [0, 0, 255, 1], 0, [0, 255, 255, 1], 0.3, [255, 255, 0, 1], 1, [0, 255, 0, 1]
  ]
};
```

### 2. 시계열 Swipe 비교
WebGL Scissor 테스트를 활용하여 두 레이어의 렌더링 영역을 제한합니다.

```typescript
layer.on('prerender', (event) => {
  const gl = event.context;
  gl.enable(gl.SCISSOR_TEST);
  gl.scissor(0, 0, pixelPosition, height);
});
```

### 3. 차분 분석 (Difference Mode)
두 시점의 픽셀값 차이를 계산하여 변화가 심한 구역을 강조합니다.

```typescript
style = {
  color: [
    'interpolate', ['linear'],
    ['-', ['band', 8], ['band', 4]], // Img2(NIR) - Img1(NIR)
    -0.5, [255, 0, 0, 1], 0, [0, 0, 0, 0], 0.5, [0, 255, 0, 1]
  ]
};
```

## 시각화 파라미터

### RGB 밴드 선택

```typescript
const vizParams = {
  min: 0,       // 최소값
  max: 255,     // 최대값
  bands: [1, 2, 3]  // R, G, B 밴드 인덱스
};
```

### WebGL 스타일

```typescript
const style = {
  color: [
    'case',
    // 유효 데이터 조건 (모든 밴드 합 > 0)
    ['>', ['+', ['band', bands[0]], ['band', bands[1]], ['band', bands[2]]], 0],
    // true: RGB 표시
    ['array', ['band', bands[0]], ['band', bands[1]], ['band', bands[2]], 1],
    // false: 투명
    ['array', 0, 0, 0, 0]
  ]
};
```

## 사용자 상호작용

### 클릭 이벤트

```typescript
map.on('click', (e) => {
  const feature = map.forEachFeatureAtPixel(e.pixel, (feat) => feat);
  
  if (feature) {
    const features = feature.get('features');
    
    if (features && features.length > 1) {
      // 클러스터 클릭 → 줌 인
      map.getView().animate({
        center: geometry.getCoordinates(),
        zoom: (map.getView().getZoom() || 0) + 2,
        duration: 500
      });
    } else {
      // 단일 피처 클릭 → 이미지 선택
      const url = actualFeature.get('imageUrl');
      if (url) onSelectImage(url);
    }
  }
});
```

### AOI 드로잉

DrawControl 컴포넌트를 통해 관심 영역을 그릴 수 있습니다:

```typescript
<DrawControl 
  map={mapInstance.current} 
  active={drawing} 
  onDrawEnd={(geom) => {
    console.log('AOI Drawn:', geom);
    setDrawing(false);
  }} 
/>
```

## 성능 최적화

### COG 스트리밍

Cloud Optimized GeoTIFF는 HTTP Range 요청을 통해 필요한 부분만 로드:

- 전체 파일 다운로드 불필요
- 현재 줌 레벨에 맞는 해상도만 로드
- 뷰포트 영역만 로드

### 클러스터링

저배율에서 수백 개의 피처를 클러스터로 그룹화하여 렌더링 성능 향상

## 디버깅

### Tile Debug 레이어

```typescript
const debugLayer = new OLTileLayer({
  source: new TileDebug(),
  zIndex: 200
});
```

### 콘솔 로그

```
GeoTIFF Loaded Successfully: https://...
Transformed extent from EPSG:32632 to EPSG:3857
Loaded 45 footprints from 50 records.
```

## 환경 변수

| 변수명 | 필수 | 기본값 | 설명 |
|--------|------|--------|------|
| `VITE_API_URL` | 선택 | `http://localhost:3000` | API 서버 URL |

## 알려진 제한사항

1. **CORS**: 일부 원격 COG 소스는 CORS 헤더가 없어 로드 실패
2. **대용량 이미지**: 10GB 이상 COG는 브라우저 메모리 제한으로 렌더링 불안정
3. **좌표계**: 동적 EPSG 조회 실패 시 올바른 위치 표시 불가

## 향후 개선 사항

- [ ] 타일 캐싱 (Service Worker)
- [ ] 오프라인 모드 지원
- [ ] 3D 지형 시각화 (Cesium 통합)
- [ ] 시계열 애니메이션
