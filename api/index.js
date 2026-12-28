import { createApp } from '../lib/app.js';
import { blobStore } from '../lib/blob.js';

const handle = createApp({ store: blobStore, setupCode: process.env.SETUP_CODE });
export const GET = handle, POST = handle;
