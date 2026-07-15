import axios from 'axios';

const PISTON_URL = process.env.PISTON_API_URL || 'http://piston:2000/api/v2';

export async function ensurePistonPackages() {
  if (PISTON_URL.includes('emkc.org')) return;

  const targetPackages = [
    { language: 'python', version: '3.10.0' },
    { language: 'node', version: '18.15.0' }, // node runtime for javascript
    { language: 'gcc', version: '10.2.0' },   // gcc runtime for c++
    { language: 'java', version: '15.0.2' }
  ];

  console.log('Waiting for local Piston container and verifying runtime packages...');
  
  // Wait up to 10 seconds for Piston API to start listening on port 2000
  for (let attempt = 1; attempt <= 10; attempt++) {
    try {
      await axios.get(`${PISTON_URL}/runtimes`);
      break;
    } catch (err) {
      if (attempt === 10) {
        console.warn('Piston container not reachable yet, will attempt package verification anyway.');
      } else {
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
  }

  for (const pkg of targetPackages) {
    try {
      await axios.post(`${PISTON_URL}/packages`, {
        language: pkg.language,
        version: pkg.version
      });
      console.log(`Verified/installed Piston runtime package: ${pkg.language}`);
    } catch (err: any) {
      console.warn(`Could not install package ${pkg.language}:`, err.response?.data?.message || err.message);
    }
  }
}
