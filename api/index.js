import { createApp } from '../lib/app.js';
import { google } from '../lib/google.js';
import { blobStore } from '../lib/blob.js';

const handle = createApp({ store: blobStore, setupCode: process.env.SETUP_CODE, google: google({ id: process.env.GOOGLE_CLIENT_ID, email: process.env.OWNER_EMAIL }) });
export const GET = handle, POST = handle;
