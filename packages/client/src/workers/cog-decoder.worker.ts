import { fromUrl, GeoTIFF } from 'geotiff';

// Cache for open TIFF files to avoid re-fetching headers
const tiffCache = new Map<string, GeoTIFF>();

self.onmessage = async (e) => {
  const { type, id, url, z, x, y } = e.data;

  if (!url && type !== 'CANCEL') return;

  try {
    if (type === 'LOAD_COG') {
        let tiff = tiffCache.get(url);
        if (!tiff) {
            tiff = await fromUrl(url);
            tiffCache.set(url, tiff);
        }

        const image = await tiff.getImage(0);
        const width = image.getWidth();
        const height = image.getHeight();
        const tileWidth = image.getTileWidth();
        const tileHeight = image.getTileHeight();
        const samplesPerPixel = image.getSamplesPerPixel();
        const origin = image.getOrigin();
        const resolution = image.getResolution();
        const bbox = image.getBoundingBox();
        const geoKeys = image.getGeoKeys();
        
        // Get all overview resolutions
        const imageCount = await tiff.getImageCount();
        const resolutions = [];
        for (let i = 0; i < imageCount; i++) {
            const img = await tiff.getImage(i);
            // Assuming resolution[0] is x-res
            const res = img.getResolution();
            if (res) resolutions.push(res[0]);
        }

        self.postMessage({
            type: 'LOAD_SUCCESS',
            id,
            metadata: {
                width,
                height,
                tileWidth,
                tileHeight,
                samplesPerPixel,
                origin,
                resolution,
                bbox,
                resolutions,
                imageCount,
                geoKeys
            }
        });

    } else if (type === 'GET_TILE') {
        const tiff = tiffCache.get(url);
        if (!tiff) throw new Error('TIFF not loaded');

        // z corresponds to image index (0 is highest res)
        // However, OpenLayers z usually goes 0 (world) -> maxZoom (details).
        // COG overviews are usually 0 (raw) -> N (smallest).
        // We will need the client to map OL Z to Image Index.
        // For now, let's assume 'z' passed here IS the image index.
        
        const imageIndex = z; 
        const image = await tiff.getImage(imageIndex);
        
        const tileWidth = image.getTileWidth();
        const tileHeight = image.getTileHeight();
        
        const window = [
            x * tileWidth,
            y * tileHeight,
            (x + 1) * tileWidth,
            (y + 1) * tileHeight
        ];

        // Ensure window is within bounds
        const imgWidth = image.getWidth();
        const imgHeight = image.getHeight();
        if (window[0] >= imgWidth || window[1] >= imgHeight) {
             // Out of bounds, return empty
              self.postMessage({ type: 'TILE_EMPTY', id });
              return;
        }
        
        if (window[2] > imgWidth) window[2] = imgWidth;
        if (window[3] > imgHeight) window[3] = imgHeight;

        const rasters = await image.readRasters({
            window,
            interleave: true,
            width: tileWidth, // Force output size to match tile size (padding if needed)
            height: tileHeight
        });
        
        // rasters is a TypedArray (e.g. Uint16Array or Float32Array)
        // We transfer the buffer
        const data = rasters as any; 
        
        const transferable: Transferable[] = data.buffer ? [data.buffer] : [];
        // Use postMessage with transfer array (Web Worker context)
        postMessage({
            type: 'TILE_LOADED',
            id,
            data: data
        }, { transfer: transferable });

    } else if (type === 'CANCEL') {
        if (url && tiffCache.has(url)) {
            const tiff = tiffCache.get(url);
            if (tiff) {
                try { await tiff.close(); } catch(e) {}
                tiffCache.delete(url);
            }
        } else if (!url) {
            // Clear all
            for (const t of tiffCache.values()) {
                try { await t.close(); } catch(e) {}
            }
            tiffCache.clear();
        }
        self.postMessage({ type: 'CANCELLED', id });

    } else if (type === 'stats') {
        // ... existing stats logic ...
        // Re-use cache if available
        let tiff = tiffCache.get(url);
        if (!tiff) {
            tiff = await fromUrl(url);
            // Don't cache here to keep legacy behavior? Or cache it?
            // Let's cache it for efficiency if they zoom in later
            tiffCache.set(url, tiff);
        }

        // Find best overview for stats (aim for ~512px width)
        let image = await tiff.getImage(0); // Default to full res
        const imageCount = await tiff.getImageCount();
        
        for (let i = 0; i < imageCount; i++) {
            const img = await tiff.getImage(i);
            const w = img.getWidth();
            if (w < 1024) { 
                image = img; 
                break; // Found a good small overview
            }
        }

        // Read the whole overview (it's small enough)
        const rasters = await image.readRasters({ interleave: true });
        const data = rasters as any; // TypedArray

        // Calculate min/max
        let min = Infinity;
        let max = -Infinity;
        
        // Iterate all pixels in the overview for accuracy
        // Since it's < 1024x1024, max 1M pixels, very fast (~5-10ms)
        const len = data.length;
        for (let i = 0; i < len; i++) {
            const val = data[i];
            // Ignore nodata/background if needed (usually 0 or specific value)
            // For now, simple min/max
            if (val < min) min = val;
            if (val > max) max = val;
        }

        // Safety fallback
        if (!isFinite(min)) min = 0;
        if (!isFinite(max)) max = 65535;

        // Ensure reasonable range (avoid 0-0 or flat images breaking visualization)
        if (min === max) {
            if (min === 0) max = 255;
            else { min = min * 0.9; max = max * 1.1; }
        }

        self.postMessage({
            type: 'stats',
            id,
            min,
            max,
            bands: image.getSamplesPerPixel()
        });
    }

  } catch (error: any) {
    self.postMessage({ type: 'ERROR', id, error: error.message });
  }
};
