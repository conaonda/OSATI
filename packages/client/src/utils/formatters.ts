export const formatDateTime = (isoString?: string): string => {
  if (!isoString) return '-';
  return new Date(isoString).toLocaleString(undefined, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
};

export const formatCoordinates = (coords: number[]): string => {
  if (!coords || coords.length < 2) return '-';
  return `${coords[1].toFixed(4)}, ${coords[0].toFixed(4)}`; // Lat, Lon
};

export const formatResolution = (res?: string): string => {
  if (!res) return '-';
  return res.endsWith('m') ? res : `${res}m`;
};

export const formatPercentage = (value?: number): string => {
  if (value === undefined || value === null) return '-';
  return `${value.toFixed(1)}%`;
};

export const formatDegrees = (value?: number): string => {
  if (value === undefined || value === null) return '-';
  return `${value.toFixed(1)}°`;
};
