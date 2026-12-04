import { isAuthenticated } from '../../../../../../lib/dashboard-auth';
import { getSelectionProcessesCollection } from '../../../../../../lib/mongodb';
import { validateProcess } from '../../../../../../lib/site-schema';
import { toObjectId } from '../../../../../../lib/catalog-store';
import { siteChanged } from '../../../../../../lib/site-admin';
import { json, unauthorized, invalid, readJson } from '../../../../../../lib/catalog-admin';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const notFound = () => json({ success: false, message: 'That process no longer exists. Please reload.' }, 404);

/** Replace a process (name, introduction and every stage, in order). */
export async function PUT(request, { params }) {
    if (!isAuthenticated(request)) return unauthorized();
    const _id = toObjectId(params.id);
    if (!_id) return notFound();
    const { ok, value, errors } = validateProcess((await readJson(request)) || {});
    if (!ok) return invalid(errors);
    try {
        const collection = await getSelectionProcessesCollection();
        const result = await collection.updateOne({ _id }, { $set: { ...value, updatedAt: new Date() } });
        if (!result.matchedCount) return notFound();
        siteChanged();
        return json({ success: true });
    } catch (error) {
        console.error('[admin/site/processes/:id] save failed:', error);
        return json({ success: false, message: 'Could not save the process. Please try again.' }, 503);
    }
}

/** Show or hide on the website. JSON: { action: 'show' | 'hide' }. */
export async function PATCH(request, { params }) {
    if (!isAuthenticated(request)) return unauthorized();
    const _id = toObjectId(params.id);
    if (!_id) return notFound();
    const body = (await readJson(request)) || {};
    if (!['show', 'hide'].includes(body.action)) return json({ success: false, message: 'Unknown action.' }, 400);
    try {
        const collection = await getSelectionProcessesCollection();
        const result = await collection.updateOne({ _id }, { $set: { visible: body.action === 'show', updatedAt: new Date() } });
        if (!result.matchedCount) return notFound();
        siteChanged();
        return json({ success: true });
    } catch (error) {
        console.error('[admin/site/processes/:id] patch failed:', error);
        return json({ success: false, message: 'Could not update the process.' }, 503);
    }
}

/** Delete a process for good (a built-in one is not copied back). */
export async function DELETE(request, { params }) {
    if (!isAuthenticated(request)) return unauthorized();
    const _id = toObjectId(params.id);
    if (!_id) return notFound();
    try {
        const collection = await getSelectionProcessesCollection();
        const result = await collection.deleteOne({ _id });
        if (!result.deletedCount) return notFound();
        siteChanged();
        return json({ success: true });
    } catch (error) {
        console.error('[admin/site/processes/:id] delete failed:', error);
        return json({ success: false, message: 'Could not delete the process.' }, 503);
    }
}
