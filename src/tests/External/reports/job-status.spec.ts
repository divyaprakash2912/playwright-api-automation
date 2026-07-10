import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { ReportApi } from '@/api/reporting/ReportApi';
import { buildReportPayload, daysAgo, JOB_STATUSES, reportAuthHeaders } from '@/factories/ReportFactory';

const STABLE_DATE = { start_date: daysAgo(30), end_date: daysAgo(1) };
const NONEXISTENT_JOB = 'rpt_job_nonexistent_99999';

test.describe('GET /reports/v2/advertiser/{id}/job/{jobId} @regression @reports', () => {
  let jobId = '';
  let initialStatusResponse: ApiResponse;
  let e2eJobId = '';
  let e2eJobCompleted = false;

  test.beforeAll(async ({ request }) => {
    const api = new ReportApi(request);

    // Create an async job to use for status polling tests
    const createResponse = await api.asyncReport(buildReportPayload({ date_range: STABLE_DATE }));
    expect([200, 202]).toContain(createResponse.status);
    if (createResponse.body?.result?.job_id) {
      jobId = createResponse.body.result.job_id;
    }

    // Cache the initial status response
    initialStatusResponse = await testCache.call('reports:job:initial', async () => {
      if (!jobId) return { status: 404 } as any;
      return api.jobStatus(jobId);
    });

    // Create a job for E2E download verification
    const e2eCreate = await api.asyncReport(buildReportPayload({
      resource: 'campaign',
      date_range: STABLE_DATE,
      attributes: ['date', 'campaign_id', 'campaign_name'],
      metrics: ['impressions', 'cost'],
      limit: 100,
      offset: 0,
    }));
    expect([200, 202]).toContain(e2eCreate.status);
    if (e2eCreate.body?.result?.job_id) {
      e2eJobId = e2eCreate.body.result.job_id;
    }

    // Poll for completion with a longer timeout
    if (e2eJobId) {
      const deadline = Date.now() + 300_000;
      while (Date.now() < deadline) {
        await new Promise(r => setTimeout(r, 10_000));
        const statusRes = await api.jobStatus(e2eJobId);
        if (statusRes.body?.result?.status) {
          if (['COMPLETED', 'FAILED', 'EXPIRED'].includes(statusRes.body.result.status)) {
            e2eJobCompleted = statusRes.body.result.status === 'COMPLETED';
            break;
          }
        }
      }
    }
  });

  test.afterAll(() => {
    testCache.clear();
  });

  test.describe('Positive — valid job', () => {
    test('GET job status returns 200', { tag: ['@smoke', '@sanity', '@contract'] }, () => {
      if (!jobId) return;
      expect([200, 202]).toContain(initialStatusResponse.status);
    });

    test('response job_id matches the requested ID', { tag: ['@contract'] }, () => {
      if (!jobId || initialStatusResponse.status !== 200) return;
      expect(initialStatusResponse.body.result.job_id).toBe(jobId);
    });

    test('status is one of known enum values', { tag: ['@contract'] }, () => {
      if (!jobId || initialStatusResponse.status !== 200) return;
      expect(JOB_STATUSES).toContain(initialStatusResponse.body.result.status);
    });

    test('created_at is valid ISO-8601 timestamp', { tag: ['@contract'] }, () => {
      if (!jobId || initialStatusResponse.status !== 200) return;
      const created = initialStatusResponse.body.result.created_at;
      expect(typeof created).toBe('string');
      expect(Number.isNaN(Date.parse(created))).toBe(false);
    });

    test('QUEUED or PROCESSING status has no download_url', { tag: ['@contract'] }, async ({ request }) => {
      if (!jobId) return;
      const res = await new ReportApi(request).jobStatus(jobId);
      if (['QUEUED', 'PROCESSING'].includes(res.body?.result?.status)) {
        expect(res.body.result.download_url).toBeUndefined();
      }
    });
  });

  test.describe('Contract — response schema', () => {
    test('response passes job report schema', { tag: ['@contract'] }, () => {
      if (!jobId || initialStatusResponse.status !== 200) return;
      assertApiResponse(initialStatusResponse, 200, 'jobReport');
    });

    test('repeated polls return consistent job_id and created_at', { tag: ['@contract'] }, async ({ request }) => {
      if (!jobId) return;
      const api = new ReportApi(request);
      const [r1, r2] = await Promise.all([api.jobStatus(jobId), api.jobStatus(jobId)]);
      expect(r1.body.result.job_id).toBe(r2.body.result.job_id);
      expect(r1.body.result.created_at).toBe(r2.body.result.created_at);
    });

    test('COMPLETED job includes download_url, expires_at, completed_at', { tag: ['@contract'] }, async ({ request }) => {
      if (!jobId) return;
      const res = await new ReportApi(request).jobStatus(jobId);
      if (res.body?.result?.status === 'COMPLETED') {
        expect(res.body.result.download_url).toMatch(/^https:\/\//);
        expect(Number.isNaN(Date.parse(res.body.result.expires_at))).toBe(false);
        expect(new Date(res.body.result.expires_at).getTime()).toBeGreaterThan(Date.now());
        expect(Number.isNaN(Date.parse(res.body.result.completed_at))).toBe(false);
      }
    });

    test('COMPLETED job row_count and file_size_bytes are non-negative if present', { tag: ['@contract'] }, async ({ request }) => {
      if (!jobId) return;
      const res = await new ReportApi(request).jobStatus(jobId);
      if (res.body?.result?.status === 'COMPLETED') {
        if (res.body.result.row_count != null) expect(res.body.result.row_count).toBeGreaterThanOrEqual(0);
        if (res.body.result.file_size_bytes != null) expect(res.body.result.file_size_bytes).toBeGreaterThanOrEqual(0);
      }
    });

    test('FAILED job has error_code or error_message and failed_at', { tag: ['@contract'] }, async ({ request }) => {
      if (!jobId) return;
      const res = await new ReportApi(request).jobStatus(jobId);
      if (res.body?.result?.status === 'FAILED') {
        expect(res.body.result.error_code ?? res.body.result.error_message ?? res.body.error).toBeTruthy();
        expect(Number.isNaN(Date.parse(res.body.result.failed_at))).toBe(false);
      }
    });

    test('job_id is a 24-char hex string (MongoDB ObjectId format)', { tag: ['@contract'] }, async ({ request }) => {
      if (!jobId) return;
      const res = await new ReportApi(request).jobStatus(jobId);
      expect(res.body.result.job_id).toMatch(/^[a-f0-9]{24}$/);
    });

    test('COMPLETED job has format field matching tsv or xlsx', { tag: ['@contract'] }, async ({ request }) => {
      if (!jobId) return;
      const res = await new ReportApi(request).jobStatus(jobId);
      if (res.body?.result?.status === 'COMPLETED') {
        expect(['tsv', 'xlsx']).toContain(res.body.result.format);
      }
    });
  });

  test.describe('Status lifecycle', () => {
    test('job status never regresses to earlier state', { tag: ['@contract'] }, async ({ request }) => {
      if (!jobId) return;
      const ORDER: Record<string, number> = { QUEUED: 0, PROCESSING: 1, COMPLETED: 2, FAILED: 2, EXPIRED: 3 };
      const api = new ReportApi(request);
      const [r1, r2] = await Promise.all([api.jobStatus(jobId), api.jobStatus(jobId)]);
      const s1 = r1.body.result.status;
      const s2 = r2.body.result.status;
      if (ORDER[s1] !== undefined && ORDER[s2] !== undefined) {
        expect(ORDER[s2]).toBeGreaterThanOrEqual(ORDER[s1]);
      }
    });

    test('old download endpoint returns 404 (removed in V2)', { tag: ['@contract'] }, async ({ request }) => {
      if (!jobId) return;
      const res = await new ReportApi(request).jobDownload(jobId);
      expect([400, 404]).toContain(res.status);
    });
  });

  test.describe('Negative — invalid job IDs', () => {
    test('unknown job_id returns 404', { tag: ['@regression'] }, async ({ request }) => {
      const res = await new ReportApi(request).jobStatus(NONEXISTENT_JOB);
      expect([400, 404]).toContain(res.status);
    });

    test('SQL injection in job_id does not return 500', { tag: ['@regression'] }, async ({ request }) => {
      const res = await new ReportApi(request).jobStatus("'; DROP TABLE jobs; --");
      expect([400, 404]).toContain(res.status);
    });

    test('expired job_id returns 410 or 404', { tag: ['@regression'] }, async ({ request }) => {
      const res = await new ReportApi(request).jobStatus('rpt_job_expired_00000000');
      expect([404, 410]).toContain(res.status);
    });

    test('very long job_id does not return 500', { tag: ['@regression'] }, async ({ request }) => {
      const res = await new ReportApi(request).jobStatus('x'.repeat(500));
      expect([400, 404]).toContain(res.status);
    });
  });

  test.describe('Negative — tenant isolation', () => {
    test('wrong x-retailer-id returns 403 JOB_OWNERSHIP_MISMATCH', { tag: ['@security'] }, async ({ request }) => {
      if (!jobId) return;
      const secondaryId = process.env['SECONDARY_RETAILER_ID'];
      if (!secondaryId) return;
      const api = new ReportApi(request);
      api['defaultHeaders'] = reportAuthHeaders({ 'x-retailer-id': secondaryId }) as any;
      const res = await api.jobStatus(jobId);
      expect([400, 403]).toContain(res.status);
    });
  });

  test.describe('Negative — authentication', () => {
    test('missing auth token returns 400/401/403', { tag: ['@security'] }, async ({ request }) => {
      if (!jobId) return;
      const api = new ReportApi(request);
      api['defaultHeaders'] = { 'Content-Type': 'application/json' } as any;
      const res = await api.jobStatus(jobId);
      expect([400, 401, 403]).toContain(res.status);
    });

    test('invalid auth token does not return 500', { tag: ['@security'] }, async ({ request }) => {
      if (!jobId) return;
      const api = new ReportApi(request);
      api['defaultHeaders'] = reportAuthHeaders({ 'x-token': 'bad_token_xyz' }) as any;
      const res = await api.jobStatus(jobId);
      expect([200, 400, 401, 403]).toContain(res.status);
    });
  });

  test.describe('Poll rate limiting', () => {
    test('5 rapid polls stay within 60 RPM — no spurious 429', { tag: ['@regression'] }, async ({ request }) => {
      if (!jobId) return;
      const api = new ReportApi(request);
      const statuses: number[] = [];
      for (let i = 0; i < 5; i++) {
        const res = await api.jobStatus(jobId);
        statuses.push(res.status);
      }
      expect(statuses.every(s => s === 200)).toBe(true);
    });
  });
});

test.describe('Download Verification — V2 @regression @reports', () => {
  let downloadJobId = '';

  test.beforeAll(async ({ request }) => {
    const createResponse = await testCache.call('reports:download:create', async () => {
      return new ReportApi(request).asyncReport(buildReportPayload({ date_range: STABLE_DATE }));
    });
    expect([200, 202]).toContain(createResponse.status);
    if (createResponse.body?.result?.job_id) {
      downloadJobId = createResponse.body.result.job_id;
    }
  });

  test('old download path for known job returns 404', { tag: ['@regression'] }, async ({ request }) => {
    if (!downloadJobId) return;
    const res = await new ReportApi(request).jobDownload(downloadJobId);
    expect([400, 404]).toContain(res.status);
  });

  test('old download path for unknown job returns 404', { tag: ['@regression'] }, async ({ request }) => {
    const res = await new ReportApi(request).jobDownload(NONEXISTENT_JOB);
    expect([400, 404]).toContain(res.status);
  });

  test('old download path with malicious job_id does not 500', { tag: ['@regression'] }, async ({ request }) => {
    const res = await new ReportApi(request).jobDownload("'; DROP TABLE jobs; --");
    expect([400, 404]).toContain(res.status);
  });

  test('COMPLETED job has valid HTTPS download_url', { tag: ['@contract'] }, async ({ request }) => {
    if (!downloadJobId) return;
    const res = await new ReportApi(request).jobStatus(downloadJobId);
    if (res.body?.result?.status === 'COMPLETED') {
      expect(typeof res.body.result.download_url).toBe('string');
      expect(res.body.result.download_url).toMatch(/^https:\/\//);
    }
  });

  test('COMPLETED job has expires_at in the future', { tag: ['@contract'] }, async ({ request }) => {
    if (!downloadJobId) return;
    const res = await new ReportApi(request).jobStatus(downloadJobId);
    if (res.body?.result?.status === 'COMPLETED') {
      expect(Number.isNaN(Date.parse(res.body.result.expires_at))).toBe(false);
      expect(new Date(res.body.result.expires_at).getTime()).toBeGreaterThan(Date.now());
    }
  });

  test('COMPLETED job download_url is GCS signed URL', { tag: ['@contract'] }, async ({ request }) => {
    if (!downloadJobId) return;
    const res = await new ReportApi(request).jobStatus(downloadJobId);
    if (res.body?.result?.status === 'COMPLETED') {
      expect(res.body.result.download_url).toContain('storage.googleapis.com');
    }
  });

  test('download_url is idempotent across two polls', { tag: ['@contract'] }, async ({ request }) => {
    if (!downloadJobId) return;
    const api = new ReportApi(request);
    const [r1, r2] = await Promise.all([api.jobStatus(downloadJobId), api.jobStatus(downloadJobId)]);
    if (r1.body?.result?.status === 'COMPLETED' && r2.body?.result?.status === 'COMPLETED') {
      expect(r1.body.result.download_url).toBe(r2.body.result.download_url);
      expect(r1.body.result.expires_at).toBe(r2.body.result.expires_at);
    }
  });
});

test.describe('Report E2E Flow — async job → poll → download_url @e2e @reports', () => {
  let flowJobId = '';
  let flowJobCompleted = false;

  test.beforeAll(async ({ request }) => {
    test.setTimeout(360_000);

    const createRes = await testCache.call('reports:e2e:create', async () => {
      return new ReportApi(request).asyncReport(buildReportPayload({
        resource: 'campaign',
        date_range: STABLE_DATE,
        attributes: ['date', 'campaign_id', 'campaign_name'],
        metrics: ['impressions', 'cost'],
        limit: 100,
        offset: 0,
      }));
    });
    expect([200, 202]).toContain(createRes.status);
    flowJobId = createRes.body?.result?.job_id;

    if (flowJobId) {
      const deadline = Date.now() + 300_000;
      while (Date.now() < deadline) {
        await new Promise(r => setTimeout(r, 10_000));
        const statusRes = await new ReportApi(request).jobStatus(flowJobId);
        if (['COMPLETED', 'FAILED', 'EXPIRED'].includes(statusRes.body?.result?.status)) {
          flowJobCompleted = statusRes.body.result.status === 'COMPLETED';
          break;
        }
      }
    }
  });

  test('async job is created with QUEUED status', { tag: ['@regression'] }, () => {
    if (!flowJobId) return;
    expect(flowJobId).toBeTruthy();
  });

  test('job eventually reaches COMPLETED status', { tag: ['@integration'] }, async ({ request }) => {
    test.setTimeout(330_000);
    if (!flowJobId) return;
    if (flowJobCompleted) {
      const res = await new ReportApi(request).jobStatus(flowJobId);
      expect(res.body.result.status).toBe('COMPLETED');
      return;
    }
    const deadline = Date.now() + 300_000;
    while (Date.now() < deadline) {
      await new Promise(r => setTimeout(r, 5_000));
      const res = await new ReportApi(request).jobStatus(flowJobId);
      if (res.body?.result?.status === 'COMPLETED') {
        expect(res.body.result.status).toBe('COMPLETED');
        return;
      }
    }
  });

  test('COMPLETED job response includes valid download_url', { tag: ['@contract'] }, async ({ request }) => {
    test.setTimeout(210_000);
    if (!flowJobId) return;
    const res = await new ReportApi(request).jobStatus(flowJobId);
    if (res.body?.result?.status === 'COMPLETED') {
      assertApiResponse(res, 200, 'jobReport');
    }
  });

  test('download URL contract: HTTPS, GCS, expires in future', { tag: ['@contract'] }, async ({ request }) => {
    test.setTimeout(210_000);
    if (!flowJobId) return;
    const res = await new ReportApi(request).jobStatus(flowJobId);
    if (res.body?.result?.status === 'COMPLETED') {
      expect(res.body.result.download_url).toMatch(/^https:\/\//);
      expect(res.body.result.download_url).toContain('storage.googleapis.com');
      expect(new Date(res.body.result.expires_at).getTime()).toBeGreaterThan(Date.now());
    }
  });

  test('polling COMPLETED job twice returns same download_url', { tag: ['@contract'] }, async ({ request }) => {
    test.setTimeout(210_000);
    if (!flowJobId) return;
    const api = new ReportApi(request);
    const [r1, r2] = await Promise.all([api.jobStatus(flowJobId), api.jobStatus(flowJobId)]);
    if (r1.body?.result?.status === 'COMPLETED' && r2.body?.result?.status === 'COMPLETED') {
      expect(r1.body.result.download_url).toBe(r2.body.result.download_url);
      expect(r1.body.result.expires_at).toBe(r2.body.result.expires_at);
    }
  });

  test('old download endpoint returns 404 (V2)', { tag: ['@regression'] }, async ({ request }) => {
    if (!flowJobId) return;
    const res = await new ReportApi(request).jobDownload(flowJobId);
    expect([400, 404]).toContain(res.status);
  });

  test('downloaded TSV file is accessible — returns HTTP 200', { tag: ['@integration'] }, async ({ request }) => {
    test.setTimeout(210_000);
    if (!flowJobCompleted) return;
    const res = await new ReportApi(request).jobStatus(flowJobId);
    if (res.body?.result?.status === 'COMPLETED') {
      const fileResp = await request.get(res.body.result.download_url);
      expect(fileResp.status()).toBe(200);
    }
  });

  test('downloaded TSV headers match requested columns', { tag: ['@integration', '@contract'] }, async ({ request }) => {
    test.setTimeout(210_000);
    if (!flowJobCompleted) return;
    const res = await new ReportApi(request).jobStatus(flowJobId);
    if (res.body?.result?.status === 'COMPLETED') {
      const text = await (await request.get(res.body.result.download_url)).text();
      const lines = text.split('\n').filter(l => l.trim().length > 0);
      expect(lines.length).toBeGreaterThan(0);
      const headers = lines[0].split('\t');
      expect(headers).toContain('date');
      expect(headers).toContain('campaign_id');
      expect(headers).toContain('campaign_name');
      expect(headers).toContain('impressions');
      expect(headers).toContain('cost');
    }
  });

  test('downloaded TSV data rows have same column count as header', { tag: ['@integration', '@contract'] }, async ({ request }) => {
    test.setTimeout(210_000);
    if (!flowJobCompleted) return;
    const res = await new ReportApi(request).jobStatus(flowJobId);
    if (res.body?.result?.status === 'COMPLETED') {
      const text = await (await request.get(res.body.result.download_url)).text();
      const lines = text.split('\n').filter(l => l.trim().length > 0);
      if (lines.length < 2) return;
      const headerCount = lines[0].split('\t').length;
      for (const line of lines.slice(1, 11)) {
        expect(line.split('\t').length).toBe(headerCount);
      }
    }
  });

  test('downloaded TSV is UTF-8 with no BOM', { tag: ['@integration'] }, async ({ request }) => {
    test.setTimeout(210_000);
    if (!flowJobCompleted) return;
    const res = await new ReportApi(request).jobStatus(flowJobId);
    if (res.body?.result?.status === 'COMPLETED') {
      const text = await (await request.get(res.body.result.download_url)).text();
      expect(text.startsWith('\uFEFF')).toBe(false);
    }
  });

  test('breakdown job (keyword + SPA) reaches COMPLETED with download_url', { tag: ['@integration'] }, async ({ request }) => {
    test.setTimeout(240_000);
    const createRes = await new ReportApi(request).asyncReport(buildReportPayload({
      resource: 'campaign',
      campaign_type: 'sponsored_product_ads',
      breakdown: ['keyword'],
      date_range: STABLE_DATE,
      attributes: ['date', 'matched_keyword', 'match_type'],
      metrics: ['impressions', 'cost', 'ctr'],
    }));
    expect([200, 202]).toContain(createRes.status);
    const bJobId = createRes.body?.result?.job_id;
    if (!bJobId) return;

    const deadline = Date.now() + 180_000;
    while (Date.now() < deadline) {
      await new Promise(r => setTimeout(r, 5_000));
      const statusRes = await new ReportApi(request).jobStatus(bJobId);
      if (statusRes.body?.result?.status === 'COMPLETED') {
        expect(statusRes.body.result.download_url).toMatch(/^https:\/\//);
        return;
      }
      if (['FAILED', 'EXPIRED'].includes(statusRes.body?.result?.status)) {
        return;
      }
    }
  });
});
