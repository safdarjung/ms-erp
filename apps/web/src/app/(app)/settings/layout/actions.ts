'use server';
import { revalidatePath } from 'next/cache';
import { withTenant } from '@ms/db';
import { requirePermission } from '@/lib/rbac';
import { toActionError } from '@/lib/forms';
import { readLetterhead, writeLetterhead } from '@/lib/documents';
import { applyPrintSettings, printSettingsInput } from '@/lib/print-settings';

export type ActionState = { error?: string; ok?: boolean; savedAt?: number };

const TEXT_FIELDS = ['name', 'factory', 'office', 'gstin', 'bankName', 'bankAcNo', 'bankIfsc', 'defaultTerms', 'accent', 'footerNote', 'signatory'] as const;
const TOGGLES = ['showHsnOnQuotations', 'showUom', 'showBank'] as const;

export async function updatePrintSettingsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const u = await requirePermission('settings.manage');
  const raw: Record<string, unknown> = {};
  for (const k of TEXT_FIELDS) raw[k] = String(formData.get(k) ?? '');
  for (const k of TOGGLES) raw[k] = formData.get(k) === 'on';
  const parsed = printSettingsInput.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Please check the form.' };
  try {
    await withTenant(u.tenantId, u.userId, async (tx) => {
      await writeLetterhead(tx, u.tenantId, applyPrintSettings(await readLetterhead(tx), parsed.data));
    });
  } catch (e) {
    return { error: toActionError(e) };
  }
  // The letterhead is on every document page and form (standard terms).
  revalidatePath('/', 'layout');
  return { ok: true, savedAt: Date.now() };
}
