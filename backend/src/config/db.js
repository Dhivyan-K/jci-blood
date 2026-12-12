import mongoose from 'mongoose';
import BloodRequest from '../models/BloodRequest.js';

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is required');
  await mongoose.connect(uri);
  const topology = await mongoose.connection.db.admin().command({ hello: 1 });
  if (!topology.setName || topology.isWritablePrimary !== true) {
    await mongoose.disconnect();
    throw new Error('MongoDB must be configured as a replica-set PRIMARY before starting the API');
  }
  console.log(`MongoDB replica set "${topology.setName}" is PRIMARY`);
  const updates = await Promise.all([
    BloodRequest.updateMany({ status: 'Partially Fulfilled' }, { $set: { status: 'Coordination', fulfillmentStatus: 'Pending' } }),
    BloodRequest.updateMany({ status: 'Cancelled - Partially Fulfilled' }, { $set: { status: 'Cancelled' } }),
    BloodRequest.updateMany({ status: 'Open' }, { $set: { status: 'Pending Review' } }),
    BloodRequest.updateMany({ status: 'In Progress' }, { $set: { status: 'Coordination' } }),
    BloodRequest.updateMany({ status: 'Fulfilled' }, { $set: { status: 'Coordination', fulfillmentStatus: 'Pending' } }),
  ]);
  const migratedCount = updates.reduce((sum, result) => sum + (result.modifiedCount || result.nModified || 0), 0);
  if (migratedCount) console.log(`Migrated ${migratedCount} legacy blood request status record(s)`);
  console.log(`MongoDB connected: ${mongoose.connection.host}`);
}
