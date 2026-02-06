import cron from 'node-cron';

console.log("Starting OSATI Crawler...");

const API_URL = process.env.API_URL || 'http://localhost:3000';
const STAC_API = 'https://earth-search.aws.element84.com/v1/search';

async function harvest() {
  console.log('Harvesting from Earth Search...');
  try {
    const response = await fetch(STAC_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        collections: ['sentinel-2-l2a'],
        limit: 5,
        query: {
          "eo:cloud_cover": { "lt": 10 }
        }
      })
    });

    if (!response.ok) throw new Error(`STAC API Error: ${response.statusText}`);
    
    const data = await response.json();
    const items = data.features || [];

    for (const item of items) {
      // Prefer visual asset for COG, or self link for STAC
      const cogUrl = item.assets?.visual?.href;
      
      if (cogUrl) {
        console.log(`Found image: ${item.id}`);
        try {
          await fetch(`${API_URL}/images`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              url: cogUrl,
              type: 'cog',
              title: `Sentinel-2: ${item.id}`,
              metadata: {
                geometry: item.geometry,
                bbox: item.bbox,
                datetime: item.properties?.datetime,
                platform: item.properties?.platform,
                instruments: item.properties?.instruments
              }
            })
          });
        } catch (err) {
          console.error(`Failed to save ${item.id}`, err);
        }
      }
    }
  } catch (error) {
    console.error('Harvest Error:', error);
  }
}

// Run immediately on start
harvest();

// Schedule every hour
cron.schedule('0 * * * *', harvest);
