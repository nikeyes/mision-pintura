/**
 * Keeps the most monsters that any team with this phone has defeated in one mission.
 * Each game keeps its own under a different `key`. Returns the record there was to beat.
 */
export function saveRecord(defeated, key, openStorage = () => localStorage) {
  try {
    const storage = openStorage();
    const previousRecord = Number(storage.getItem(key));
    if (defeated > previousRecord) storage.setItem(key, defeated);
    return previousRecord;
  } catch {
    return defeated; // The browser blocks storage, so nobody knows whether this is a record.
  }
}
