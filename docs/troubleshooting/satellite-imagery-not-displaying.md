# 트러블슈팅: 위성영상이 지도에 표시되지 않는 문제

**날짜**: 2026-02-10  
**영향 범위**: MapComponent.tsx (COG 위성영상 렌더링)  
**심각도**: Critical

## 문제 증상

### 1차 증상
- 위성영상 선택 시 로딩 스피너가 정상적으로 표시됨
- 로딩 완료 후 스피너는 사라지지만 **위성영상이 표시되지 않음**
- 지도는 정상적으로 이동/확대되는 것처럼 보임

### 2차 증상 (심화)
- 위성영상 클릭 시 **풋프린트와 다른 위치로 확대/이동**
- 줌아웃 시 **베이스맵(OSM)이 왜곡되어 표시됨**
- 베이스맵의 타일이 비정상적으로 늘어나거나 찌그러짐

### 확인된 로그
- 브라우저 콘솔에 특별한 에러 없음
- `Worker stats received: [min] [max]` 정상 출력
- `Loaded X footprints from Y records` 정상 출력
- React key 중복 경고만 존재 (직접 원인 아님)

---

## 원인 분석

### 근본 원인

#### 1. WebGLTileLayer 초기 스타일 미설정
**위치**: `MapComponent.tsx` - `renderAsync()`, `renderSync()`

```typescript
// 문제 코드
const newLayer = new WebGLTileLayer({
    source: source,
    zIndex: 100,
    opacity: opacity
});
// 스타일 설정 없이 바로 추가
mapInstance.current.addLayer(newLayer);
```

**원인**:
- `WebGLTileLayer`는 생성 시 `style` 속성이 필수
- 스타일 없이 레이어를 추가하면 **투명하게 렌더링됨**
- 타일 데이터는 정상적으로 로드되지만 화면에 표시되지 않음

---

#### 2. 맵 View의 Projection 강제 변경
**위치**: `MapComponent.tsx:782-789` (renderAsync 내부)

```typescript
// 문제 코드
if (projection !== mapProjection.getCode()) {
    console.log(`Updating map view to match source projection: ${projection}`);
    const newView = new View({
        projection: projection,  // COG의 projection (예: EPSG:32636 UTM)
        center: [0, 0],
        zoom: 2
    });
    mapInstance.current.setView(newView); // ← 맵 전체가 UTM으로 변경!
}
```

**원인**:
- COG 이미지의 projection(예: EPSG:32636)과 베이스맵 projection(EPSG:3857)이 다를 때
- **맵 전체의 View를 COG projection으로 강제 변경**
- 베이스맵(OSM)은 EPSG:3857용 타일인데 EPSG:32636으로 해석되어 왜곡됨

**OpenLayers의 Projection 처리 방식**:
- **`TileLayer`**: 소스와 뷰의 projection이 다르면 자동으로 reprojection (성능 비용 발생)
- **`WebGLTileLayer`**: **Reprojection 미지원** - 소스와 뷰의 projection이 반드시 일치해야 함
- DataTile source를 COG projection으로 설정하고 뷰를 3857로 유지하면 → 렌더링 실패

---

#### 3. DataTile vs GeoTIFF Source의 차이

| 특징 | DataTile Source | GeoTIFF Source |
|------|----------------|----------------|
| 데이터 처리 | Worker에서 직접 TypedArray 생성 | TIFF 파싱 후 자동 타일 생성 |
| Reprojection | **수동 구현 필요** (worker에서 직접 처리) | **자동 처리** (OpenLayers 내장) |
| 성능 | 높음 (최적화 가능) | 중간 |
| 사용 사례 | 커스텀 픽셀 처리, NDVI 계산 | 표준 GeoTIFF 표시 |

**현재 상황**:
- `renderAsync`: DataTile 사용 → Reprojection 미구현 → 렌더링 실패
- `renderSync`: GeoTIFF 사용 → 자동 Reprojection → 정상 작동

---

## 해결 방법

### 최종 해결책 (적용됨)

#### 1. WebGLTileLayer 초기 스타일 설정

**변경 위치**: `renderSync()`, `renderAsync()` 내부

```typescript
// 수정 후 코드
const newLayer = new WebGLTileLayer({
    source: source,
    zIndex: 100,
    opacity: opacity
});

// 초기 스타일 설정 추가
const { min, max } = calculatedStats || { min: 0, max: 255 };
const { bands } = vizParams;
const style = {
    color: [
        'case',
        ['>', ['+', ['band', bands[0]], ['band', bands[1]], ['band', bands[2]]], 0],
        ['array', 
            ['/', ['-', ['band', bands[0]], min], ['-', max, min]], 
            ['/', ['-', ['band', bands[1]], min], ['-', max, min]], 
            ['/', ['-', ['band', bands[2]], min], ['-', max, min]], 
            1
        ],
        ['array', 0, 0, 0, 0]
    ],
};
newLayer.setStyle(style);

newLayer.setOpacity(opacity);
mapInstance.current?.addLayer(newLayer);
```

---

#### 2. 맵 View Projection 변경 제거 + Extent 변환

**변경 위치**: `renderAsync()` - Zoom to extent 로직

```typescript
// 수정 전
if (projection !== mapProjection.getCode()) {
    const newView = new View({ projection: projection, center: [0, 0], zoom: 2 });
    mapInstance.current.setView(newView); // ← 제거!
    extentToFit = extent;
}

// 수정 후
if (projection !== mapProjection.getCode()) {
    try {
        extentToFit = transformExtent(extent, projection, mapProjection.getCode());
    } catch(e) {
        console.warn('Extent transform failed:', e);
        extentToFit = extent;
    }
}
mapInstance.current.getView().fit(extentToFit, { padding: [50, 50, 50, 50], duration: 500 });
```

**핵심**:
- 맵 View는 항상 **EPSG:3857 유지**
- COG의 extent만 EPSG:3857로 변환하여 이동
- 베이스맵 왜곡 방지

---

#### 3. GeoTIFF Source 사용 (renderSync 강제 사용)

**변경 위치**: COG Layer updates useEffect

```typescript
// 수정 전
if (analysisMode !== 'none' && cogUrlCompare) {
    renderSync();
    return;
}
const renderAsync = async () => { /* DataTile 로직 */ };
renderAsync();

// 수정 후
// ALWAYS use renderSync (GeoTIFF handles reprojection automatically)
renderSync();
return;
```

**이유**:
- GeoTIFF source는 OpenLayers가 자동으로 reprojection 처리
- DataTile source는 worker에서 직접 reprojection 구현 필요 (복잡도 높음)
- 현재 단계에서는 GeoTIFF source 사용이 가장 안정적

---

## 기술적 배경

### OpenLayers의 Projection 처리

1. **Map View의 Projection**
   - 맵 전체가 사용하는 기준 좌표계
   - 모든 레이어는 이 좌표계로 변환되어 표시됨
   - 일반적으로 Web Mercator (EPSG:3857) 사용

2. **Layer Source의 Projection**
   - 각 레이어 데이터의 원본 좌표계
   - View projection과 다를 경우 변환 필요

3. **Reprojection 지원 여부**
   - `TileLayer` (Canvas): ✅ 자동 reprojection 지원
   - `WebGLTileLayer`: ❌ Reprojection 미지원 (성능 최적화)
   - `VectorLayer`: ✅ 자동 reprojection 지원

### COG (Cloud Optimized GeoTIFF)의 특성

- UTM 등 지역별 투영 좌표계 사용 (EPSG:32636, EPSG:32637 등)
- 베이스맵(EPSG:3857)과 좌표계가 다름
- 좌표계 변환 필수

---

## 재발 방지

### 1. 새로운 레이어 추가 시 체크리스트

- [ ] WebGLTileLayer 생성 시 초기 스타일 설정 확인
- [ ] Source의 projection과 View의 projection 일치 여부 확인
- [ ] Projection이 다를 경우 reprojection 전략 수립:
  - GeoTIFF source 사용 (자동 reprojection)
  - 또는 Worker에서 수동 reprojection 구현
- [ ] Extent 변환 시 `transformExtent` 사용
- [ ] **절대 `mapInstance.setView()`로 projection 변경 금지**

### 2. 코드 리뷰 포인트

```typescript
// ❌ 금지 패턴
const newView = new View({ projection: 'EPSG:32636', ... });
mapInstance.current.setView(newView);

// ✅ 권장 패턴
const extentIn3857 = transformExtent(extent, 'EPSG:32636', 'EPSG:3857');
mapInstance.current.getView().fit(extentIn3857, { ... });
```

### 3. 테스트 시나리오

다음 상황에서 테스트 필수:
- [ ] EPSG:3857 COG 로드
- [ ] UTM (EPSG:32xxx) COG 로드
- [ ] 베이스맵 전환 시 왜곡 여부 확인
- [ ] 여러 COG 연속 선택 시 동작 확인

---

## 참고 자료

- [OpenLayers Projection Documentation](https://openlayers.org/en/latest/apidoc/module-ol_proj.html)
- [WebGLTileLayer Limitations](https://openlayers.org/en/latest/apidoc/module-ol_layer_WebGLTile-WebGLTileLayer.html)
- [GeoTIFF Source](https://openlayers.org/en/latest/apidoc/module-ol_source_GeoTIFF-GeoTIFFSource.html)

---

## 관련 파일

- `packages/client/src/components/MapComponent.tsx`
- `packages/client/src/workers/cog-decoder.worker.ts`

## 작성자

AI Assistant (Sisyphus) - 2026-02-10
