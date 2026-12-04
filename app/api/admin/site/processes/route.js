import { isAuthenticated } from '../../../../../lib/dashboard-auth';
import { getSelectionProcessesCollection } from '../../../../../lib/mongodb';
import { validateProcess } from '../../../../../lib/site-schema';
import { uniqueKey } from '../../../../../lib/catalog-store';
import { siteChanged } from '../../../../../lib/site-admin';
import { json, unauthorized, invalid, readJson } from '../../../../../lib/catalog-admin';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Add a selection process (appended after the others). */
export async function POST(request) {
    if (!isAuthenticated(request)) return unauthorized();
    const { ok, value, errors } = validateProcess((await readJson(request)) || {});
    if (!ok) return invalid(errors);
    try {
        const collection = await getSelectionProcessesCollection();
        const last = await collection.find({}, { projection: { order: 1 } }).sort({ order: -1 }).limit(1).next();
        const now = new Date();
        const doc = { ...value, key: await uniqueKey(collection, value.name), order: (last?.order ?? -1) + 1, source: 'admin', createdAt: now, updatedAt: now };
        const result = await collection.insertOne(doc);
        siteChanged();
        return json({ success: true, id: String(result.insertedId) }, 201);
    } catch (error) {
        console.error('[admin/site/processes] create failed:', error);
        return json({ success: false, message: 'Could not save the process. Please try again.' }, 503);
    }
}
