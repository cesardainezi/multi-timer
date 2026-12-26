const SETTINGS_KEY = "multiTimer";

function saveSettings(alarms, repeat) {
    try {
        localStorage.setItem(
            SETTINGS_KEY,
            JSON.stringify({
                alarms,
                repeat,
            }),
        );
    } catch (error) {
        // O timer continua funcionando em memória mesmo sem armazenamento.
        console.warn("Não foi possível salvar as configurações do timer.", error);
    }
}

function loadSettings() {
    try {
        const raw = localStorage.getItem(SETTINGS_KEY);
        if (raw === null) return;

        const saved = JSON.parse(raw);
        if (!Array.isArray(saved?.alarms)) return;

        const settings = {};
        const validAlarms = saved.alarms.map(normalizeAlarm).filter(Boolean);
        // Uma lista vazia é intencional. Uma lista toda inválida mantém os padrões.
        if (saved.alarms.length === 0 || validAlarms.length > 0) {
            settings.alarms = validAlarms;
        }
        if (typeof saved.repeat === "boolean") {
            settings.repeat = saved.repeat;
        }
        return settings;
    } catch (error) {
        console.warn("Não foi possível carregar as configurações do timer.", error);
    }
}
