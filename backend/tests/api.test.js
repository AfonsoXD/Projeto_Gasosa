import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.js';

async function startTestServer() {
  const mockFetch = async (url) => {
    if (url.endsWith('/motorcycles/brands')) {
      return new Response(JSON.stringify([{ code: '80', name: 'HONDA' }]), { status: 200 });
    }
    if (url.endsWith('/motorcycles/brands/80/models')) {
      return new Response(JSON.stringify([{ code: '10840', name: 'CG 160 TITAN Flex' }]), { status: 200 });
    }
    if (url.endsWith('/motorcycles/brands/80/models/10840/years')) {
      return new Response(JSON.stringify([{ code: '2025-5', name: '2025' }]), { status: 200 });
    }
    if (url.endsWith('/motorcycles/brands/80/models/10840/years/2025-5')) {
      return new Response(
        JSON.stringify({
          vehicleType: 2,
          price: 'R$ 19.500,00',
          brand: 'HONDA',
          model: 'CG 160 TITAN Flex',
          modelYear: 2025,
          fuel: 'Flex',
          codeFipe: '811142-1',
        }),
        { status: 200 }
      );
    }
    return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
  };

  const { app, db } = createApp({ dbPath: ':memory:', fetchImpl: mockFetch });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  return {
    baseUrl,
    close: () =>
      new Promise((resolve) => {
        server.close(() => {
          db.close();
          resolve();
        });
      }),
  };
}

test('Fluxo completo da API Gasosa (FIPE -> Specs -> Evaluate -> History)', async () => {
  const ctx = await startTestServer();
  try {
    // 1. Health check
    const health = await fetch(`${ctx.baseUrl}/api/health`).then((r) => r.json());
    assert.equal(health.status, 'ok');
    assert.equal(health.scope, 'motorcycles-only');

    // 2. Marcas FIPE
    const brandsRes = await fetch(`${ctx.baseUrl}/api/motorcycles/brands`).then((r) => r.json());
    assert.equal(brandsRes.brands[0].name, 'HONDA');

    // 3. Specs da moto
    const specsRes = await fetch(
      `${ctx.baseUrl}/api/motorcycles/specs?brandId=80&modelId=10840&yearId=2025-5&fuelType=gasoline&roadType=mixed`
    ).then((r) => r.json());
    assert.equal(specsRes.motorcycle.fipePrice, 'R$ 19.500,00');
    assert.equal(specsRes.spec.cc, 162);

    // 4. Avaliação + salvamento no histórico SQLite
    const evalRes = await fetch(`${ctx.baseUrl}/api/fuel/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        brandName: 'HONDA',
        modelName: 'CG 160 TITAN Flex',
        yearLabel: '2025',
        fipeFuel: 'Flex',
        fuelType: 'gasoline',
        roadType: 'mixed',
        distanceKm: 320,
        liters: 8,
        fuelPrice: 6.1,
        saveToHistory: true,
      }),
    });
    assert.equal(evalRes.status, 201);
    const evalData = await evalRes.json();
    assert.equal(evalData.result.actualKmL, 40);
    assert.equal(evalData.result.rating, 'good');
    assert.ok(evalData.savedRecord.id);

    // 5. Listagem e remoção do histórico
    const historyRes = await fetch(`${ctx.baseUrl}/api/history`).then((r) => r.json());
    assert.equal(historyRes.items.length, 1);
    assert.equal(historyRes.stats.totalChecks, 1);

    const delRes = await fetch(`${ctx.baseUrl}/api/history/${evalData.savedRecord.id}`, {
      method: 'DELETE',
    });
    assert.equal(delRes.status, 200);

    const emptyHistory = await fetch(`${ctx.baseUrl}/api/history`).then((r) => r.json());
    assert.equal(emptyHistory.items.length, 0);
  } finally {
    await ctx.close();
  }
});
