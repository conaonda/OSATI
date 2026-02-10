export interface FilterParams {
  startDate?: string;
  endDate?: string;
  maxCloudCover?: number;
  sources?: string[];
  seriesId?: string;
  bbox?: [number, number, number, number];
  point?: { lat: number; lng: number };
  includeInvalid?: boolean;
}

/**
 * Builds a WHERE clause and query parameters for filtering images.
 * Shared between statistics and image list APIs to ensure consistency.
 */
export function buildImageFilterQuery(params: FilterParams): {
  whereClause: string;
  queryParams: any[];
} {
  const conditions: string[] = ['1=1'];
  const queryParams: any[] = [];

  // Filter valid images (default: false, show all to restore data)
  if (params.includeInvalid === false) {
    conditions.push('is_valid = 1');
  }

  // Date range filters
  if (params.startDate) {
    conditions.push("json_extract(metadata, '$.datetime') >= ?");
    queryParams.push(params.startDate);
  }

  if (params.endDate) {
    // Include the entire end date by appending T23:59:59Z
    conditions.push("json_extract(metadata, '$.datetime') <= ?");
    queryParams.push(params.endDate + 'T23:59:59Z');
  }

  // Cloud cover filter (applies only if present in metadata)
  if (params.maxCloudCover !== undefined) {
    conditions.push(`(
      json_extract(metadata, '$.cloudCover') IS NULL 
      OR CAST(json_extract(metadata, '$.cloudCover') AS REAL) <= ?
    )`);
    queryParams.push(params.maxCloudCover);
  }

  // Data source filter
  if (params.sources && params.sources.length > 0) {
    const placeholders = params.sources.map(() => '?').join(',');
    conditions.push(`json_extract(metadata, '$.sourceId') IN (${placeholders})`);
    queryParams.push(...params.sources);
  }

  // Series ID filter
  if (params.seriesId) {
    conditions.push('series_id = ?');
    queryParams.push(params.seriesId);
  }

  // Point search: intersection with image bounding box
  if (params.point) {
    const { lat, lng } = params.point;
    if (!isNaN(lat) && !isNaN(lng)) {
      conditions.push(`CAST(json_extract(metadata, '$.bbox[0]') AS REAL) <= ? 
               AND CAST(json_extract(metadata, '$.bbox[2]') AS REAL) >= ? 
               AND CAST(json_extract(metadata, '$.bbox[1]') AS REAL) <= ? 
               AND CAST(json_extract(metadata, '$.bbox[3]') AS REAL) >= ?`);
      queryParams.push(lng, lng, lat, lat);
    }
  }

  // Bounding box filter: intersection check
  if (params.bbox) {
    const [minLon, minLat, maxLon, maxLat] = params.bbox;
    if (![minLon, minLat, maxLon, maxLat].some(isNaN)) {
      conditions.push(`NOT (
        CAST(json_extract(metadata, '$.bbox[0]') AS REAL) > ? OR 
        CAST(json_extract(metadata, '$.bbox[2]') AS REAL) < ? OR 
        CAST(json_extract(metadata, '$.bbox[1]') AS REAL) > ? OR 
        CAST(json_extract(metadata, '$.bbox[3]') AS REAL) < ?
      )`);
      queryParams.push(maxLon, minLon, maxLat, minLat);
    }
  }

  return {
    whereClause: conditions.join(' AND '),
    queryParams
  };
}
