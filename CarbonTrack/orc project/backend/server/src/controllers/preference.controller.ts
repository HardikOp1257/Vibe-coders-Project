import { Request, Response } from 'express';
import UserPreference, { SwapStatus, SwapSelection, EcoTipAction, IUserPreference } from '../models/UserPreference';

const SWAP_STATUSES: SwapStatus[] = ['planned', 'saved', 'completed', 'removed'];

function serialize(pref: IUserPreference | null) {
  if (!pref) return { swaps: [], ecoTipActions: [] };
  return {
    swaps: pref.swaps.map((s) => ({
      id: s.id,
      status: s.status,
      projectedSavingsKg: s.projectedSavingsKg,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
    })),
    ecoTipActions: pref.ecoTipActions.map((a) => ({
      id: a.id,
      bookmark: a.bookmark,
      like: a.like,
      completed: a.completed,
      updatedAt: a.updatedAt,
    })),
  };
}

async function getOrCreatePreference(userId: string): Promise<IUserPreference> {
  let pref = await UserPreference.findOne({ userId });
  if (!pref) {
    pref = await UserPreference.create({ userId, swaps: [], ecoTipActions: [] });
  }
  return pref;
}

/**
 * GET /api/preferences
 * Returns the authenticated user's persisted swap selections and eco-tip
 * interactions. Account-scoped via the JWT user id.
 */
export async function getPreferences(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }
    const pref = await UserPreference.findOne({ userId });
    res.status(200).json({ success: true, data: serialize(pref) });
  } catch (error) {
    console.error('Get preferences error:', error);
    res.status(500).json({ success: false, message: 'An error occurred while fetching preferences' });
  }
}

/**
 * PUT /api/preferences/swaps/:id
 * Upsert (or remove) a swap selection for the current user.
 * body: { status: 'planned' | 'saved' | 'completed' | 'removed', projectedSavingsKg? }
 */
export async function upsertSwap(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    const status = req.body?.status as SwapStatus;
    const projectedSavingsKg = Number.isFinite(Number(req.body?.projectedSavingsKg))
      ? Number(req.body.projectedSavingsKg)
      : null;

    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }
    if (!id || !id.trim()) {
      res.status(400).json({ success: false, message: 'Swap id is required' });
      return;
    }
    if (!SWAP_STATUSES.includes(status)) {
      res.status(400).json({ success: false, message: 'Invalid swap status' });
      return;
    }

    const pref = await getOrCreatePreference(userId);

    if (status === 'removed') {
      pref.swaps = pref.swaps.filter((s) => s.id !== id);
      await pref.save();
      res.status(200).json({ success: true, data: serialize(pref) });
      return;
    }

    const index = pref.swaps.findIndex((s) => s.id === id);
    if (index >= 0) {
      pref.swaps[index].status = status;
      if (projectedSavingsKg != null) pref.swaps[index].projectedSavingsKg = projectedSavingsKg;
      pref.swaps[index].updatedAt = new Date();
    } else {
      pref.swaps.push({
        id,
        status,
        projectedSavingsKg,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as SwapSelection);
    }

    await pref.save();
    res.status(200).json({ success: true, data: serialize(pref) });
  } catch (error) {
    console.error('Upsert swap error:', error);
    res.status(500).json({ success: false, message: 'An error occurred while saving the swap' });
  }
}

/**
 * PUT /api/preferences/eco-tips/:id
 * Update the given eco-tip action flags for the current user.
 * body: { bookmark?, like?, completed? } boolean toggles (send true/false).
 */
export async function updateEcoTipAction(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    const { bookmark, like, completed } = req.body ?? {};

    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }
    if (!id || !id.trim()) {
      res.status(400).json({ success: false, message: 'Eco-tip id is required' });
      return;
    }

    const pref = await getOrCreatePreference(userId);
    const index = pref.ecoTipActions.findIndex((a) => a.id === id);

    if (index < 0) {
      pref.ecoTipActions.push({
        id,
        bookmark: false,
        like: false,
        completed: false,
        updatedAt: new Date(),
      } as EcoTipAction);
    }

    const action = pref.ecoTipActions.find((a) => a.id === id)!;
    if (typeof bookmark === 'boolean') action.bookmark = bookmark;
    if (typeof like === 'boolean') action.like = like;
    if (typeof completed === 'boolean') action.completed = completed;
    action.updatedAt = new Date();

    await pref.save();
    res.status(200).json({ success: true, data: serialize(pref) });
  } catch (error) {
    console.error('Update eco-tip action error:', error);
    res.status(500).json({ success: false, message: 'An error occurred while saving the eco-tip action' });
  }
}
