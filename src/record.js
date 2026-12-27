// Under 'record', some phones still have the one of an older mission, with other rules.
const KEY = 'workshop-record';

/** Keeps the most monsters that any team with this phone has defeated in one mission. Returns the record there was to beat. */
export function saveRecord(defeated, openStorage = () => localStorage) {
  try {
    const storage = openStorage();
    const previousRecord = Number(storage.getItem(KEY));
    if (defeated > previousRecord) storage.setItem(KEY, defeated);
    return previousRecord;
  } catch {
    return defeated; // The browser blocks storage, so nobody knows whether this is a record.
  }
}

export function forgetRecord(openStorage = () => localStorage) {
  try {
    openStorage().removeItem(KEY);
  } catch { /* The browser blocks storage, so there is none. */ }
}

export function missionTitle(defeated, previousRecord) {
  if (defeated > previousRecord) return '¡Nuevo récord!';
  if (!previousRecord) return 'Monstruos vencidos';
  return defeated === previousRecord ? '¡Récord igualado!' : `¡A ${previousRecord - defeated} del récord!`;
}
