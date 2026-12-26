let currentIndex = 0;
let remainingTime = 0;
let endTime = 0;
let running = false;
let timerInterval = null;

let phase = "idle";

function getNextIndex() {
    if (currentIndex + 1 < alarms.length) {
        return currentIndex + 1;
    }

    return isRepeating() ? 0 : -1;
}

function startTimer() {
    if (running || alarms.length === 0) return;

    if (remainingTime <= 0) resetCurrentAlarm();

    timerAudio.prepare();
    running = true;
    endTime = Date.now() + remainingTime * 1000;
    if (phase === "idle") phase = "countdown";
    if (phase === "ringing") timerAudio.start(remainingTime);

    timerInterval = setInterval(tick, 100);
    updateDisplay();
}

function pauseTimer() {
    if (!running) return;
    // A pausa pode ocorrer entre o fim da fase e o próximo tick.
    syncTimer(Date.now(), false);
    stopTimer();
    updateDisplay();
}

function stopTimer() {
    clearInterval(timerInterval);
    timerAudio.stop();
    timerInterval = null;
    running = false;
}

function resetCurrentAlarm() {
    stopTimer();
    phase = "idle";
    remainingTime = alarms[currentIndex]?.duration ?? 0;
}

function resetTimer() {
    currentIndex = 0;
    resetCurrentAlarm();
    renderAlarms();
}

function finishSequence() {
    stopTimer();
    phase = "idle";
    remainingTime = 0;
}

function syncTimer(now, playSound = true) {
    const expired = now >= endTime;
    if (expired) {
        timerAudio.stop();
        // Ciclos completos levam à mesma fase do mesmo alarme.
        if (isRepeating()) {
            const cycleMs = alarms.reduce(
                (total, alarm) => total + (alarm.duration + alarm.soundDuration) * 1000,
                0,
            );
            if (now - endTime >= cycleMs) {
                endTime += Math.floor((now - endTime) / cycleMs) * cycleMs;
            }
        }
    }

    // Cada fase começa no término previsto da anterior.
    while (now >= endTime) {
        if (phase === "countdown") {
            phase = "ringing";
            endTime += alarms[currentIndex].soundDuration * 1000;
        } else {
            const nextIndex = getNextIndex();
            if (nextIndex === -1) {
                finishSequence();
                return;
            }
            currentIndex = nextIndex;
            phase = "countdown";
            endTime += alarms[currentIndex].duration * 1000;
        }
    }

    remainingTime = (endTime - now) / 1000;
    if (expired && playSound && phase === "ringing") timerAudio.start(remainingTime);
}

function tick() {
    if (!running) return;
    const now = Date.now();
    const expired = now >= endTime;
    syncTimer(now);

    if (expired) updateDisplay();
    else updateTimerDisplay();
}

function advanceAlarm() {
    if (!alarms.length) return;
    const nextIndex = getNextIndex();
    if (nextIndex === -1) {
        finishSequence();
    } else {
        timerAudio.stop();
        currentIndex = nextIndex;
        phase = "countdown";
        remainingTime = alarms[currentIndex].duration;
        if (running) endTime = Date.now() + remainingTime * 1000;
    }
    updateDisplay();
}

function onAlarmRemoved(index) {
    const deletingCurrent = index === currentIndex;

    if (index < currentIndex) {
        currentIndex--;
    }

    if (deletingCurrent) {
        currentIndex = alarms.length ? currentIndex % alarms.length : 0;
        resetCurrentAlarm();
    }
}
