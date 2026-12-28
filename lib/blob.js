// Penyimpanan asli: Vercel Blob (store privat).
import { BlobNotFoundError, BlobPreconditionFailedError, BlobStoreSuspendedError, del, get, head, issueSignedToken, presignUrl, put } from '@vercel/blob';

const H = 36e5, access = 'private', strong = t => t?.replace(/^W\//, '') || null;
const turn = e => { if (e instanceof BlobPreconditionFailedError || /already exists/i.test(e?.message || '')) return Object.assign(new Error('bentrok'), { conflict: true }); if (e instanceof BlobStoreSuspendedError) e.suspended = true; return e; };

let pass = null;
export const blobStore = {
  async read(path, { fresh, etag } = {}) {
    try {
      const r = await get(path, { access, useCache: !fresh, ifNoneMatch: etag });
      if (!r) return null; if (r.statusCode === 304) return { same: true };
      return { text: await new Response(r.stream).text(), etag: strong(r.blob.etag) };
    } catch (e) { if (e instanceof BlobNotFoundError) return null; throw turn(e); }
  },
  async etag(path) { try { return (await head(path)).etag; } catch (e) { if (e instanceof BlobNotFoundError) return null; throw turn(e); } },
  // Tanpa etag dan tanpa overwrite, tulisan ditolak kalau berkasnya sudah ada.
  async write(path, text, { etag, overwrite = false, ttlDays } = {}) {
    try { return (await put(path, text, { access, contentType: 'application/json', allowOverwrite: overwrite || !!etag, ...(etag ? { ifMatch: etag } : {}), ...(ttlDays ? { ttlDays } : {}) })).etag; } catch (e) { throw turn(e); }
  },
  async remove(paths) { for (let i = 0; i < paths.length; i += 100) await del(paths.slice(i, i + 100)); },
  async stream(path) { try { const r = await get(path, { access }); return r && { stream: r.stream, type: r.blob.contentType, size: r.blob.size }; } catch (e) { if (e instanceof BlobNotFoundError) return null; throw turn(e); } },
  // Tautan baca berlaku 3 sampai 6 jam dan tetap sama selama 3 jam, supaya cache browser kepakai.
  async signGet(pathname) {
    if (!pass || pass.validUntil - Date.now() < 7 * H) pass = await issueSignedToken({ pathname: '*', operations: ['get'], validUntil: Date.now() + 24 * H });
    return (await presignUrl(pass, { operation: 'get', pathname, access, validUntil: (Math.floor(Date.now() / (3 * H)) + 2) * 3 * H })).presignedUrl;
  },
  async signPut(pathname, maximumSizeInBytes) {
    const validUntil = Date.now() + H, t = await issueSignedToken({ pathname, operations: ['put'], validUntil, maximumSizeInBytes });
    return (await presignUrl(t, { operation: 'put', pathname, access, validUntil, maximumSizeInBytes, allowOverwrite: false, addRandomSuffix: false, cacheControlMaxAge: 31536000 })).presignedUrl;
  },
};
