// Idempotent seeding: match records by name so a second run never creates duplicates.

/** Comparison key: trimmed, inner whitespace collapsed, lower-cased (optionally for a locale such as "tr"). */
export const nameKey = (name, locale) => String(name ?? '').trim().replace(/\s+/g, ' ').toLocaleLowerCase(locale);

/** Items of `wanted` whose name is not in `existing`. */
export const ensureByName = (existing, wanted, { locale } = /** @type {{ locale?: string }} */ ({})) => {
  const have = new Set(existing.map((item) => nameKey(item.name, locale)));
  return wanted.filter((item) => !have.has(nameKey(item.name, locale)));
};

/** Finds a record by name in a list (undefined when missing). */
export const findByName = (list, name, { locale } = /** @type {{ locale?: string }} */ ({})) => {
  const key = nameKey(name, locale);
  return list.find((item) => nameKey(item.name, locale) === key);
};

/** Adds a marker prefix (e.g. "ZZ ") to a display name unless it is already there. */
export const withPrefix = (name, prefix) => (name.startsWith(prefix) ? name : `${prefix}${name}`);
