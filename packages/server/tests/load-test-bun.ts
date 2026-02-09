// Bun script to simulate load testing using fetch
// Usage: bun run load-test-bun.ts

const BASE_URL = 'http://localhost:3000';
const CONCURRENCY = 50;
const DURATION_MS = 10000; // 10 seconds
const TOTAL_REQUESTS = 1000;

async function runLoadTest() {
  console.log(`🚀 Starting Load Test against ${BASE_URL}`);
  console.log(`   Concurrency: ${CONCURRENCY}`);
  console.log(`   Target Requests: ${TOTAL_REQUESTS}`);

  let completed = 0;
  let success = 0;
  let failed = 0;
  const start = performance.now();
  const latencies: number[] = [];

  const worker = async (id: number) => {
    while (completed < TOTAL_REQUESTS) {
      completed++;
      const reqStart = performance.now();
      try {
        const res = await fetch(`${BASE_URL}/images?limit=20`);
        const reqEnd = performance.now();
        latencies.push(reqEnd - reqStart);
        
        if (res.status === 200) {
          success++;
        } else {
          failed++;
          if (failed < 5) console.error(`[Worker ${id}] Request failed: ${res.status}`);
        }
      } catch (e) {
        failed++;
        if (failed < 5) console.error(`[Worker ${id}] Error:`, e);
      }
    }
  };

  const workers = Array.from({ length: CONCURRENCY }, (_, i) => worker(i + 1));
  
  await Promise.all(workers);
  
  const end = performance.now();
  const duration = (end - start) / 1000;
  const rps = completed / duration;
  const avgLatency = latencies.reduce((a, b) => a + b, 0) / latencies.length;
  const p95Latency = latencies.sort((a, b) => a - b)[Math.floor(latencies.length * 0.95)];

  console.log('\n📊 Load Test Results');
  console.log('-----------------------------------');
  console.log(`Duration:       ${duration.toFixed(2)}s`);
  console.log(`Total Requests: ${completed}`);
  console.log(`Success:        ${success}`);
  console.log(`Failed:         ${failed}`);
  console.log(`RPS:            ${rps.toFixed(2)} req/s`);
  console.log(`Avg Latency:    ${avgLatency.toFixed(2)}ms`);
  console.log(`P95 Latency:    ${p95Latency.toFixed(2)}ms`);
  console.log('-----------------------------------');
  
  if (failed > 0 || p95Latency > 500) {
    console.error('❌ Load Test FAILED (Errors > 0 or P95 > 500ms)');
    process.exit(1);
  } else {
    console.log('✅ Load Test PASSED');
    process.exit(0);
  }
}

runLoadTest();
