export default async function globalTeardown(): Promise<void> {
  const timestamp = new Date().toISOString();
  console.log('=== API Test Session Ended ===');
  console.log(`Finished at : ${timestamp}`);
  console.log('==============================');
}
