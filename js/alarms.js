const MAX_NAME_LENGTH = 80;
const MAX_MINUTES = 9999;
const MAX_SOUND_SECONDS = 300;
const DEFAULT_SOUND_SECONDS = 5;

let alarms = [
    {
        name: "Alarme 1",
        duration: 16 * 60,
        soundDuration: DEFAULT_SOUND_SECONDS,
    },
    {
        name: "Alarme 2",
        duration: 6 * 60,
        soundDuration: DEFAULT_SOUND_SECONDS,
    },
];

function normalizeAlarm(value) {
    if (!value || typeof value.name !== "string") return null;

    const name = value.name
        .replace(/[\r\n]/g, "")
        .trim()
        .slice(0, MAX_NAME_LENGTH);
    const { duration, soundDuration } = value;
    if (!name || !Number.isInteger(duration) || duration < 1 || duration > MAX_MINUTES * 60 + 59) {
        return null;
    }

    // Versões anteriores permitiam alarmes sem duração do som.
    const validSound =
        Number.isInteger(soundDuration) && soundDuration >= 1 && soundDuration <= MAX_SOUND_SECONDS;

    return {
        name,
        duration,
        soundDuration: validSound ? soundDuration : DEFAULT_SOUND_SECONDS,
    };
}

function setAlarm(index, value) {
    const alarm = normalizeAlarm(value);
    if (!alarm) return null;
    if (index === null) alarms.push(alarm);
    else alarms[index] = alarm;
    return alarm;
}

function removeAlarm(index) {
    alarms.splice(index, 1);
}
