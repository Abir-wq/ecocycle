import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ecocycle';

// Reuse one client across hot reloads / serverless invocations
const g = globalThis;
if (!g._mongoClient) g._mongoClient = new MongoClient(uri);

export const client = g._mongoClient;
export const db = client.db(process.env.MONGODB_DB || undefined);
