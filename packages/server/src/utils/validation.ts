export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

export function validateImageMetadata(
  metadata: any, 
  thumbnailUrl: string | undefined | null, 
  url: string
): ValidationResult {
  const errors: string[] = [];

  // Required: url (COG) is non-empty string
  if (!url || typeof url !== 'string' || url.trim() === '') {
    errors.push('URL is required and must be a non-empty string');
  }

  // Optional: thumbnailUrl range check if present
  if (thumbnailUrl !== undefined && thumbnailUrl !== null && thumbnailUrl.trim() === '') {
    errors.push('Thumbnail URL must be a non-empty string if provided');
  }

  if (!metadata) {
    errors.push('Metadata is missing');
    return { isValid: false, errors };
  }

  // Note: title/id in metadata are optional as they are often stored in the table columns

  // Required fields: datetime
  if (!metadata.datetime) {
    errors.push('Metadata must have datetime');
  }

  // Required fields: bbox OR geometry
  const hasBbox = Array.isArray(metadata.bbox) && metadata.bbox.length === 4;
  const hasGeometry = metadata.geometry && typeof metadata.geometry === 'object' && metadata.geometry.type && metadata.geometry.coordinates;

  if (!hasBbox && !hasGeometry) {
    errors.push('Metadata must have either bbox or geometry');
  }

  // bbox is valid array [minLon, minLat, maxLon, maxLat] if present
  if (metadata.bbox && !hasBbox) {
    errors.push('Bbox must be an array of 4 numbers');
  } else if (hasBbox) {
    if (metadata.bbox.some((val: any) => typeof val !== 'number' || isNaN(val))) {
      errors.push('Bbox must contain only valid numbers');
    }
  }

  // geometry is object with type and coordinates if present
  if (metadata.geometry && !hasGeometry) {
    errors.push('Geometry must be an object with type and coordinates');
  }

  // Optional: cloudCover range check (0-100) if present
  if (metadata.cloudCover !== undefined && metadata.cloudCover !== null) {
    const cloudCover = Number(metadata.cloudCover);
    if (isNaN(cloudCover) || cloudCover < 0 || cloudCover > 100) {
      errors.push('Cloud cover must be a number between 0 and 100');
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}
