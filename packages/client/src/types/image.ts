export interface Geometry {
  type: string;
  coordinates: any[];
}

export interface ImageMetadata {
  // Temporal
  datetime: string;
  
  // Optical Specific
  cloudCover?: number;
  sunAzimuth?: number;
  sunElevation?: number;
  
  // Basic Info
  platform?: string;
  sourceId: string;
  sourceName: string;
  dataType: 'optical' | 'sar' | 'dem' | 'aerial';
  resolution: string;
  
  // Spatial
  geometry: Geometry;
  bbox: [number, number, number, number];
  
  // SAR Specific
  polarization?: string;
  orbitState?: string;
  relativeOrbit?: number;
  
  // Assets
  assets?: Record<string, { href: string; type?: string }>;
}

export interface Image {
  id: number;
  url: string;
  type: string;
  title: string;
  metadata: string | ImageMetadata; // Can be JSON string from DB or parsed object
  thumbnail_url?: string;
  series_id?: string;
  created_at: string;
}
