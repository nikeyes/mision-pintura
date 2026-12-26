const KEY = 'record';

/** Keeps the most monsters that any team with this phone has defeated in one mission. */
export function saveRecord(storage, defeated) {
  const previous = Number(storage.getItem(KEY));
  const isNew = defeated > previous;
  if (isNew) storage.setItem(KEY, defeated);
  return { best: Math.max(defeated, previous), isNew };
}
