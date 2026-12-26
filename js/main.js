// Integração entre os controles, a sequência e as preferências.
function isRepeating() {
    return repeat.checked;
}

function persistSettings() {
    saveSettings(alarms, isRepeating());
}

function saveAlarm(index, value) {
    const alarm = setAlarm(index, value);
    if (!alarm) return null;
    if (index === currentIndex || (index === null && alarms.length === 1)) {
        resetCurrentAlarm();
    }
    persistSettings();
    return alarm;
}

const desktop = globalThis.__TAURI__?.core;

if (desktop) {
    about.querySelector("a").addEventListener("click", (event) => {
        event.preventDefault();
        desktop.invoke("open_repository").catch(console.error);
    });
}

async function deleteAlarm(index) {
    const alarm = alarms[index];
    const language = document.documentElement.lang.startsWith("pt") ? "pt" : "en";
    const confirmed = desktop
        ? await desktop.invoke("confirm_delete", { language }).catch((error) => {
              console.error(error);
              return false;
          })
        : confirm(language === "pt" ? "Excluir este alarme?" : "Delete this alarm?");
    if (!confirmed || alarms[index] !== alarm) return;
    removeAlarm(index);
    onAlarmRemoved(index);
    persistSettings();
    renderAlarms();
    const nextItem = alarmItems[index] ?? alarmItems.at(-1);
    (nextItem?.querySelector(".edit-btn") ?? addBtn).focus();
}

aboutBtn.addEventListener("click", () => {
    const open = about.classList.toggle("open");
    about.inert = !open;
    aboutBtn.setAttribute("aria-expanded", String(open));
});

function closeAbout(event) {
    if (event.key !== "Escape" || about.inert) return;
    aboutBtn.click();
    aboutBtn.focus();
}

about.addEventListener("keydown", closeAbout);
aboutBtn.addEventListener("keydown", closeAbout);

playBtn.addEventListener("click", () => {
    running ? pauseTimer() : startTimer();
});

resetBtn.addEventListener("click", resetTimer);

skipBtn.addEventListener("click", advanceAlarm);

const addEditor = createAlarmEditor(addBtn);
alarmList.before(addEditor);
addBtn.addEventListener("click", () => toggleEditor(addEditor));

repeat.addEventListener("change", () => {
    persistSettings();
    updateDisplay();
});

// ========================================
// Inicialização
// ========================================
const settings = loadSettings();
if (settings?.alarms) alarms = settings.alarms;
if (settings?.repeat !== undefined) repeat.checked = settings.repeat;
resetTimer();
