import assert from 'node:assert/strict';
import test from 'node:test';
import { redCellCompatibility } from '../src/services/bloodCompatibility.js';

test('red-cell compatibility follows donor-to-recipient ABO and Rh rules', () => {
  assert.equal(redCellCompatibility('O-', 'AB+'), 'Compatible');
  assert.equal(redCellCompatibility('A+', 'AB+'), 'Compatible');
  assert.equal(redCellCompatibility('AB-', 'A-'), 'Incompatible');
  assert.equal(redCellCompatibility('O+', 'O-'), 'Incompatible');
});

test('unknown blood groups remain unverified', () => {
  assert.equal(redCellCompatibility('unknown', 'A+'), 'Unverified');
  assert.equal(redCellCompatibility('A+', 'unknown'), 'Unverified');
});
