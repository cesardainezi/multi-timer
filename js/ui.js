const pauseIcon = /* HTML */ `
    <svg aria-hidden="true" viewBox="0 0 24 24">
        <rect x="5" y="3" width="5" height="18" rx="1" />
        <rect x="14" y="3" width="5" height="18" rx="1" />
    </svg>
`;

// ========================================
// Elementos HTML
// ========================================

const timerStatus = document.getElementById("timer-status");
const countdown = document.getElementById("countdown");
const progress = document.getElementById("timer-progress");
const currentAlarm = document.getElementById("current-alarm");
const nextAlarm = document.getElementById("next-alarm");
const alarmList = document.getElementById("alarm-list");

const playBtn = document.getElementById("play-btn");
const playIcon = playBtn.innerHTML;
const resetBtn = document.getElementById("reset-btn");
const skipBtn = document.getElementById("skip-btn");
const addBtn = document.getElementById("add-alarm-btn");
const repeat = document.getElementById("repeat");

const aboutBtn = document.getElementById("about-btn");
const about = document.getElementById("about");

function formatTime(seconds) {
    seconds = Math.max(0, Math.ceil(seconds));

    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:` + `${String(secs).padStart(2, "0")}`;
}

// ========================================
// Atualização da interface
// ========================================

const alarmItems = [];
let activeItem = null;
let displayedSeconds = null;

function updateTimerDisplay() {
    const seconds = Math.ceil(remainingTime);
    if (seconds !== displayedSeconds) {
        countdown.textContent = formatTime(seconds);
        displayedSeconds = seconds;
    }

    const alarm = alarms[currentIndex];
    if (!alarm) {
        progress.value = 0;
        return;
    }

    const duration = phase === "ringing" ? alarm.soundDuration : alarm.duration;
    progress.value = Math.min(100, (remainingTime / duration) * 100);
}

function announceTimer(alarm) {
    let message = "Nenhum alarme";
    if (alarm) {
        const state = running
            ? phase === "ringing"
                ? "Tocando"
                : "Contagem em andamento"
            : remainingTime === 0
              ? "Sequência encerrada"
              : phase === "idle"
                ? "Pronto"
                : "Pausado";
        message = alarm.name + ", " + (currentIndex + 1) + " de " + alarms.length + ". " + state;
    }
    if (timerStatus.textContent !== message) timerStatus.textContent = message;
}

function updateDisplay() {
    updateTimerDisplay();

    const item = alarmItems[currentIndex] ?? null;
    if (item !== activeItem) {
        activeItem?.classList.remove("active");
        activeItem?.setAttribute("aria-current", "false");
        item?.setAttribute("aria-current", "step");
        item?.classList.add("active");
        activeItem = item;
    }

    const alarm = alarms[currentIndex];
    announceTimer(alarm);
    const action = running ? "Pausar" : "Iniciar";

    if (playBtn.title !== action) {
        playBtn.innerHTML = running ? pauseIcon : playIcon;

        playBtn.title = action;
        playBtn.setAttribute("aria-label", action);
    }

    playBtn.disabled = !alarm;
    resetBtn.disabled = !alarm;
    skipBtn.disabled = !alarm;

    const ringing = phase === "ringing";
    countdown.classList.toggle("ringing", ringing && running);
    progress.classList.toggle("ringing", ringing && running);

    if (!alarm) {
        currentAlarm.textContent = "Nenhum alarme";
        nextAlarm.textContent = "Adicione um alarme";
        return;
    }

    currentAlarm.textContent = ringing
        ? alarm.name + (running ? " — Tocando" : " — Pausado")
        : `${alarm.name} (${currentIndex + 1} de ${alarms.length})`;

    const nextIndex = getNextIndex();

    nextAlarm.textContent =
        nextIndex >= 0
            ? `Próximo: ${alarms[nextIndex].name} — ` + formatTime(alarms[nextIndex].duration)
            : "Último alarme";
}

function createAlarmEditor(trigger, index = null) {
    const creating = index === null;

    const editor = document.createElement("div");
    editor.className = "alarm-editor expandable";
    editor.inert = true;
    editor.trigger = trigger;
    editor.id = creating ? "new-alarm" : "editor-" + index;
    trigger.setAttribute("aria-controls", editor.id);
    trigger.setAttribute("aria-expanded", "false");

    editor.innerHTML = /* HTML */ `
        <div class="editor-wrapper">
            <form class="editor-form panel">
                <label>
                    Nome do alarme
                    <input type="text" class="input-name" maxlength="${MAX_NAME_LENGTH}" required />
                </label>

                <div class="editor-duration">
                    <div>
                        <label>
                            Minutos
                            <input
                                type="number"
                                inputmode="numeric"
                                class="input-minutes"
                                min="0"
                                max="${MAX_MINUTES}"
                                required
                            />
                        </label>
                    </div>

                    <div>
                        <label>
                            Segundos
                            <input
                                type="number"
                                inputmode="numeric"
                                class="input-seconds"
                                min="0"
                                max="59"
                                required
                            />
                        </label>
                    </div>
                </div>

                <div class="editor-sound">
                    <label>
                        Duração do som (segundos)

                        <input
                            type="number"
                            inputmode="numeric"
                            class="input-sound-duration"
                            min="1"
                            max="${MAX_SOUND_SECONDS}"
                            required
                        />
                    </label>
                </div>

                <div class="editor-actions">
                    <button type="button" class="cancel-btn">Cancelar</button>

                    <button type="submit" class="save-btn">Salvar</button>
                </div>
            </form>
        </div>
    `;

    const form = editor.querySelector("form");
    form.setAttribute("aria-label", creating ? "Adicionar alarme" : "Editar alarme " + (index + 1));

    const nameInput = editor.querySelector(".input-name");

    const minutesInput = editor.querySelector(".input-minutes");

    const secondsInput = editor.querySelector(".input-seconds");

    const soundDurationInput = editor.querySelector(".input-sound-duration");

    // Carrega os valores atuais ao abrir.

    editor.loadValues = () => {
        const alarm = creating
            ? {
                  name: `Alarme ${alarms.length + 1}`,
                  duration: 300,
                  soundDuration: DEFAULT_SOUND_SECONDS,
              }
            : alarms[index];

        soundDurationInput.value = alarm.soundDuration ?? 5;

        nameInput.value = alarm.name;
        minutesInput.value = Math.floor(alarm.duration / 60);
        secondsInput.value = alarm.duration % 60;

        minutesInput.setCustomValidity("");
    };

    // Cancela a edição.

    function cancelEdit() {
        closeEditors();
        trigger.focus();
    }
    editor.querySelector(".cancel-btn").onclick = cancelEdit;
    editor.addEventListener("keydown", (event) => {
        if (event.key === "Escape") cancelEdit();
    });

    form.addEventListener("input", () => {
        minutesInput.setCustomValidity("");
    });

    // Salva as alterações.

    form.addEventListener("submit", (event) => {
        event.preventDefault();

        const duration = Number(minutesInput.value) * 60 + Number(secondsInput.value);

        if (duration <= 0) {
            minutesInput.setCustomValidity("Informe uma duração maior que zero.");

            minutesInput.reportValidity();
            return;
        }

        const alarm = saveAlarm(index, {
            name:
                nameInput.value.trim() ||
                (creating ? `Alarme ${alarms.length + 1}` : alarms[index].name),
            duration,
            soundDuration: Number(soundDurationInput.value),
        });
        if (!alarm) return;

        closeEditors();
        if (creating) {
            renderAlarms();
        } else {
            const group = editor.closest(".alarm-group");
            group.querySelector(".alarm-name").textContent = alarm.name;
            labelAlarmActions(trigger, group.querySelector(".delete-btn"), index, alarm.name);
            group.querySelector(".alarm-duration").textContent = formatTime(duration);
            updateDisplay();
        }
        trigger.focus();
    });

    return editor;
}

function closeEditors() {
    document.querySelectorAll(".alarm-editor.open").forEach((editor) => {
        editor.classList.remove("open");
        editor.inert = true;

        editor.trigger.setAttribute("aria-expanded", "false");
    });
}

function toggleEditor(editor) {
    const isOpen = editor.classList.contains("open");

    closeEditors();

    if (!isOpen) {
        editor.loadValues();
        editor.inert = false;
        editor.classList.add("open");

        editor.trigger.setAttribute("aria-expanded", "true");
        const name = editor.querySelector(".input-name");
        name.focus();
        name.select();
    }
}

function labelAlarmActions(edit, remove, index, name) {
    const label = " alarme " + (index + 1) + ", " + name;
    edit.setAttribute("aria-label", "Configurar" + label);
    remove.setAttribute("aria-label", "Excluir" + label);
}

function renderAlarms() {
    alarmList.replaceChildren();
    alarmItems.length = 0;
    activeItem = null;

    alarms.forEach((alarm, index) => {
        const group = document.createElement("li");
        group.className = "alarm-group";

        const item = document.createElement("div");
        item.className = "alarm-item";
        alarmItems.push(item);

        const name = document.createElement("span");
        name.className = "alarm-name";
        name.textContent = alarm.name;

        const duration = document.createElement("span");
        duration.className = "alarm-duration";
        duration.textContent = formatTime(alarm.duration);

        const edit = document.createElement("button");

        edit.className = "edit-btn";
        edit.title = "Configurar alarme";

        edit.innerHTML = /* HTML */ `
            <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
            >
                <path
                    d="M12.22 2h-.44a2 2 0 0 0-2 2v.18
                         a2 2 0 0 1-1 1.73l-.43.25
                         a2 2 0 0 1-2 0l-.15-.08
                         a2 2 0 0 0-2.73.73l-.22.38
                         a2 2 0 0 0 .73 2.73l.15.1
                         a2 2 0 0 1 1 1.72v.51
                         a2 2 0 0 1-1 1.74l-.15.09
                         a2 2 0 0 0-.73 2.73l.22.38
                         a2 2 0 0 0 2.73.73l.15-.08
                         a2 2 0 0 1 2 0l.43.25
                         a2 2 0 0 1 1 1.73V20
                         a2 2 0 0 0 2 2h.44
                         a2 2 0 0 0 2-2v-.18
                         a2 2 0 0 1 1-1.73l.43-.25
                         a2 2 0 0 1 2 0l.15.08
                         a2 2 0 0 0 2.73-.73l.22-.38
                         a2 2 0 0 0-.73-2.73l-.15-.09
                         a2 2 0 0 1-1-1.74v-.51
                         a2 2 0 0 1 1-1.72l.15-.1
                         a2 2 0 0 0 .73-2.73l-.22-.38
                         a2 2 0 0 0-2.73-.73l-.15.08
                         a2 2 0 0 1-2 0l-.43-.25
                         a2 2 0 0 1-1-1.73V4
                         a2 2 0 0 0-2-2z"
                />

                <circle cx="12" cy="12" r="3" />
            </svg>
        `;

        const remove = document.createElement("button");

        remove.className = "delete-btn";
        remove.title = "Excluir alarme";
        labelAlarmActions(edit, remove, index, alarm.name);

        remove.innerHTML = /* HTML */ `
            <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
            >
                <path d="M3 6h18" />
                <path
                    d="M19 6v14a2 2 0 0 1-2 2H7
                         a2 2 0 0 1-2-2V6"
                />
                <path
                    d="M8 6V4a2 2 0 0 1 2-2h4
                         a2 2 0 0 1 2 2v2"
                />
                <line x1="10" x2="10" y1="11" y2="17" />
                <line x1="14" x2="14" y1="11" y2="17" />
            </svg>
        `;

        remove.onclick = () => deleteAlarm(index);

        const editor = createAlarmEditor(edit, index);

        edit.onclick = () => toggleEditor(editor);

        item.append(name, duration, edit, remove);
        group.append(item, editor);

        alarmList.appendChild(group);
    });

    updateDisplay();
}
