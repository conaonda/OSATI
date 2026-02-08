import { fromUrl } from 'geotiff';

self.onmessage = async (e) => {
  const { url, bbox } = e.data;
  if (!url) return;

  try {
    const tiff = await fromUrl(url);
    const image = await tiff.getImage();
    
    // If bbox is provided, read that specific window
    // Otherwise just read the first image
    const rasters = await image.readRasters({
      window: bbox || undefined,
      interleave: true
    });

    (self as any).postMessage({ 
      rasters: rasters, 
      width: image.getWidth(), 
      height: image.getHeight() 
    }, [(rasters as any).buffer]);
  } catch (error: any) {
    self.postMessage({ error: error.message });
  }
};
