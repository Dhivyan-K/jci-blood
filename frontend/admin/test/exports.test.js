import assert from 'node:assert/strict';
import test from 'node:test';
import { strFromU8, unzipSync } from 'fflate';
import { buildWorkbookArchive } from '../src/lib/exports.js';

test('Excel export archives all requested sheets with headers, filters, and date cells', async () => {
  const archive = await buildWorkbookArchive([
    {
      name: 'Donors',
      rows: [{ Name: 'A & B', 'Confirmed date': new Date('2025-03-04T00:00:00.000Z'), Count: 2 }],
    },
    { name: 'Donation history', rows: [{ Donor: 'A & B', Status: 'Confirmed' }] },
  ]);
  const files = unzipSync(archive);
  const workbookXml = strFromU8(files['xl/workbook.xml']);
  const donorSheet = strFromU8(files['xl/worksheets/sheet1.xml']);

  assert.match(workbookXml, /name="Donors"/);
  assert.match(workbookXml, /name="Donation history"/);
  assert.match(donorSheet, /<autoFilter ref="A1:C2"\/>/);
  assert.match(donorSheet, /A &amp; B/);
  assert.match(donorSheet, /<c r="B2" s="2"><v>/);
});
