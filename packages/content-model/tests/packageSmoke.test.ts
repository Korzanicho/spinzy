import assert from 'node:assert/strict';
import { test } from 'node:test';

test('the package entry point can be imported', async () => {
  const contentModel = await import('../src/index.ts');
  assert.equal(typeof contentModel, 'object');
});
