const timerAudio = (() => {
    let audioContext = null;
    const activeOscillators = new Set();
    function prepareAudio() {
        try {
            audioContext ??= new AudioContext();

            if (audioContext.state === "suspended") {
                audioContext.resume().catch(console.error);
            }
        } catch (error) {
            console.error("Áudio indisponível", error);
        }
    }

    function playAlarmSound(soundDuration) {
        // ========================================
        // Configurações do som
        // ========================================

        const beepCount = 4;
        const beepDuration = 0.1;
        const beepInterval = 0.12;

        const sequencePause = 1.0;

        const waveType = "square";
        const frequency = 1340;

        const initialVolume = 0.2;
        const finalVolume = 0.001;
        const decayDuration = 0.1;

        // ========================================
        // Cálculo das sequências
        // ========================================

        if (!audioContext || soundDuration <= 0) return;

        const now = audioContext.currentTime;
        const soundEnd = now + soundDuration;

        const sequenceDuration = (beepCount - 1) * beepInterval + beepDuration;

        const cycleDuration = sequenceDuration + sequencePause;

        const sequenceCount = Math.ceil(soundDuration / cycleDuration);

        // ========================================
        // Síntese do som
        // ========================================

        for (let j = 0; j < sequenceCount; j++) {
            for (let i = 0; i < beepCount; i++) {
                const start = now + j * cycleDuration + i * beepInterval;

                if (start >= soundEnd) break;

                const stop = Math.min(start + beepDuration, soundEnd);

                const oscillator = audioContext.createOscillator();
                const gain = audioContext.createGain();

                oscillator.type = waveType;
                oscillator.frequency.value = frequency;

                gain.gain.setValueAtTime(initialVolume, start);

                gain.gain.exponentialRampToValueAtTime(
                    finalVolume,
                    Math.min(start + decayDuration, stop),
                );

                oscillator.connect(gain);
                gain.connect(audioContext.destination);

                oscillator.start(start);
                oscillator.stop(stop);

                activeOscillators.add(oscillator);

                oscillator.onended = () => {
                    activeOscillators.delete(oscillator);
                    oscillator.disconnect();
                    gain.disconnect();
                };
            }
        }
    }

    function startAlarmSound(seconds) {
        stopAlarmSound();
        playAlarmSound(seconds);
    }

    function stopAlarmSound() {
        activeOscillators.forEach((oscillator) => {
            oscillator.stop();
        });

        activeOscillators.clear();
    }
    return { prepare: prepareAudio, start: startAlarmSound, stop: stopAlarmSound };
})();
