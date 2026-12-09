// Cleanup helper: try to delete, fall back to archiving, otherwise record why it was skipped.

export const emptySummary = () => ({ done: 0, skipped: /** @type {string[]} */ ([]) });

/**
 * @param {{ done: number, skipped: string[] }} summary
 * @param {string} label  Shown in the skipped list
 * @param {{ remove?: () => Promise<unknown>, archive?: () => Promise<unknown>, explain?: (error: Error) => string }} actions
 * @returns {Promise<'deleted' | 'archived' | 'skipped'>}
 */
export const removeOrArchive = async (summary, label, { remove, archive, explain = (error) => error.message }) => {
  let lastError;
  for (const [outcome, action] of /** @type {const} */ ([['deleted', remove], ['archived', archive]])) {
    if (!action) continue;
    try {
      await action();
      summary.done += 1;
      return outcome;
    } catch (error) {
      lastError = error;
    }
  }
  summary.skipped.push(`${label}: ${lastError ? explain(lastError) : 'no action available'}`);
  return 'skipped';
};
