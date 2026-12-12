import assert from 'node:assert/strict';
import test from 'node:test';
import mongoose from 'mongoose';
import Notification from '../src/models/Notification.js';

test('notifications for the same recipient receive distinct dedupe keys', () => {
  const recipient = new mongoose.Types.ObjectId();
  const createNotification = () => new Notification({
    recipient,
    title: 'Workflow update',
    message: 'A request changed.',
    category: 'Requests',
  });

  assert.notEqual(createNotification().dedupeKey, createNotification().dedupeKey);
});
