const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
const handler = source.slice(source.indexOf('  const lookupVehicleVin = async () => {'), source.indexOf('  const [archivedReports,'));
async function run({ vin = '5UXWX7C50BA123456', result, fail, confirm = true, cancel = false } = {}) {
  let vehicle = { year: '2011', make: 'Old make', model: 'Old model', roNumber: '123', mileage: '45000' };
  let message = '', calls = 0, requestedUrl, busy, applied = false;
  const ref = { current: null };
  const context = { URL, AbortController, setTimeout, clearTimeout, vehicleInfo: vehicle, vinPhotoBusy: false,
    document: { getElementById: () => ({ value: vin }) }, vinLookupRequest: ref,
    setVinLookupBusy: value => { busy = value; }, setVinLookupMessage: value => { message = value; },
    setShowVinScanner: () => {}, window: { confirm: () => confirm },
    setVehicleInfo: update => { applied = true; vehicle = update(vehicle); },
    fetch: async url => { calls++; requestedUrl = url; if (fail) return { ok: false };
      if (cancel) ref.current = null;
      return { ok: true, json: async () => ({ Results: result ? [result] : [] }) }; }
  };
  await vm.runInNewContext(handler + '\nlookupVehicleVin();', context);
  return { vehicle, message, calls, requestedUrl, busy, applied };
}
(async () => {
  const good = { ModelYear: '2011', Make: 'BMW', Model: 'X3', ErrorCode: '0' };
  const success = await run({ result: good });
  assert.equal(success.vehicle.make, 'BMW');
  assert.equal(success.vehicle.model, 'X3');
  assert.equal(success.vehicle.roNumber, '123');
  assert.equal(success.vehicle.mileage, '45000');
  assert.match(success.requestedUrl, /decodevinvaluesextended\/5UXWX7C50BA123456\?format=json&modelyear=2011$/);
  assert.equal(success.busy, false);
  assert.equal((await run({ vin: '5UXWX7C5*BA' })).calls, 0);
  assert.equal((await run({ vin: 'IIIIIIIIIIIIIIIII' })).calls, 0);
  assert.equal((await run({ fail: true })).applied, false);
  assert.equal((await run()).applied, false);
  const partial = await run({ result: { Make: 'BMW', ErrorCode: '6', ErrorText: 'Incomplete VIN' } });
  assert.equal(partial.vehicle.model, 'Old model');
  assert.equal(partial.vehicle.make, 'BMW');
  assert.equal((await run({ result: { ...good, ErrorCode: '1' }, confirm: false })).applied, false);
  assert.equal((await run({ result: good, cancel: true })).applied, false);
  console.log('VIN lookup checks passed: mapping, preserved fields, validation, unavailable/empty results, warnings, cancellation.');
})().catch(error => { console.error(error); process.exitCode = 1; });
