import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '10s', target: 50 }, // Ramp up to 50 users
    { duration: '20s', target: 50 }, // Stay at 50 users
    { duration: '10s', target: 0 },  // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests should be below 500ms
  },
};

const BASE_URL = 'http://localhost:3000';

export default function () {
  // Scenario 1: Search Images
  const searchRes = http.get(`${BASE_URL}/images?limit=20`);
  check(searchRes, { 
    'search status was 200': (r) => r.status === 200,
    'search duration < 500ms': (r) => r.timings.duration < 500
  });

  // Scenario 2: Get Specific Image (Mock ID 1)
  const detailRes = http.get(`${BASE_URL}/images/1`);
  check(detailRes, { 
    'detail status was 200': (r) => r.status === 200 
  });

  sleep(1);
}
