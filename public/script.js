const audioContext = new (window.AudioContext || window.webkitAudioContext)();

const notes = [
    { note: 'C4', freq: 261.63, key: 'a', type: 'white' },
    { note: 'C#4', freq: 277.18, key: 'w', type: 'black' },
    { note: 'D4', freq: 293.66, key: 's', type: 'white' },
    { note: 'D#4', freq: 311.13, key: 'e', type: 'black' },
    { note: 'E4', freq: 329.63, key: 'd', type: 'white' },
    { note: 'F4', freq: 349.23, key: 'f', type: 'white' },
    { note: 'F#4', freq: 369.99, key: 't', type: 'black' },
    { note: 'G4', freq: 392.00, key: 'g', type: 'white' },
    { note: 'G#4', freq: 415.30, key: 'y', type: 'black' },
    { note: 'A4', freq: 440.00, key: 'h', type: 'white' },
    { note: 'A#4', freq: 466.16, key: 'u', type: 'black' },
    { note: 'B4', freq: 493.88, key: 'j', type: 'white' },
    { note: 'C5', freq: 523.25, key: 'k', type: 'white' },
    { note: 'C#5', freq: 554.37, key: 'o', type: 'black' },
    { note: 'D5', freq: 587.33, key: 'l', type: 'white' }
];

let activeOscillators = {};
let isRecording = false;
let startTime = 0;
let recordedMelody = [];

const keyboardDiv = document.getElementById('keyboard');
const recordBtn = document.getElementById('record-btn');
const stopBtn = document.getElementById('stop-btn');
const saveBtn = document.getElementById('save-btn');
const recordingStatus = document.getElementById('recording-status');
const melodiesList = document.getElementById('melodies-list');
const saveModal = document.getElementById('save-modal');
const melodyNameInput = document.getElementById('melody-name');
const cancelSaveBtn = document.getElementById('cancel-save-btn');
const confirmSaveBtn = document.getElementById('confirm-save-btn');

// Initialize keyboard UI
function renderKeyboard() {
    keyboardDiv.innerHTML = '';
    notes.forEach((n) => {
        const keyDiv = document.createElement('div');
        keyDiv.className = `piano-key ${n.type}-key cursor-pointer`;
        keyDiv.dataset.note = n.note;
        keyDiv.dataset.freq = n.freq;

        const label = document.createElement('div');
        label.className = 'key-label font-mono';
        label.innerText = n.key.toUpperCase();

        keyDiv.appendChild(label);

        keyDiv.addEventListener('mousedown', () => playNote(n.note, n.freq));
        keyDiv.addEventListener('mouseup', () => stopNote(n.note));
        keyDiv.addEventListener('mouseleave', () => stopNote(n.note));

        keyboardDiv.appendChild(keyDiv);
    });
}

function playNote(noteName, freq, time = null) {
    if (activeOscillators[noteName]) return; // Already playing

    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(freq, audioContext.currentTime);

    // ADSR Envelope
    const attackTime = 0.05;
    const decayTime = 0.1;
    const sustainLevel = 0.5;
    const releaseTime = 0.5;

    gainNode.gain.setValueAtTime(0, audioContext.currentTime);
    gainNode.gain.linearRampToValueAtTime(1, audioContext.currentTime + attackTime);
    gainNode.gain.linearRampToValueAtTime(sustainLevel, audioContext.currentTime + attackTime + decayTime);

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.start();

    activeOscillators[noteName] = { oscillator, gainNode };

    // Highlight key
    const keyDiv = document.querySelector(`.piano-key[data-note="${noteName}"]`);
    if (keyDiv) keyDiv.classList.add('active');

    if (isRecording) {
        const timestamp = time || (Date.now() - startTime);
        recordedMelody.push({ action: 'down', note: noteName, freq, timestamp });
    }
}

function stopNote(noteName, time = null) {
    if (!activeOscillators[noteName]) return;

    const { oscillator, gainNode } = activeOscillators[noteName];
    const releaseTime = 0.5;

    gainNode.gain.cancelScheduledValues(audioContext.currentTime);
    gainNode.gain.setValueAtTime(gainNode.gain.value, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + releaseTime);

    oscillator.stop(audioContext.currentTime + releaseTime);

    delete activeOscillators[noteName];

    // Remove highlight
    const keyDiv = document.querySelector(`.piano-key[data-note="${noteName}"]`);
    if (keyDiv) keyDiv.classList.remove('active');

    if (isRecording) {
        const timestamp = time || (Date.now() - startTime);
        recordedMelody.push({ action: 'up', note: noteName, freq: 0, timestamp });
    }
}

// Keyboard mapping
document.addEventListener('keydown', (e) => {
    if (e.repeat) return; // Ignore holding key down for multiple triggers
    if (saveModal.classList.contains('hidden') === false) return; // don't play if modal open

    const note = notes.find(n => n.key === e.key.toLowerCase());
    if (note) {
        playNote(note.note, note.freq);
    }
});

document.addEventListener('keyup', (e) => {
    const note = notes.find(n => n.key === e.key.toLowerCase());
    if (note) {
        stopNote(note.note);
    }
});

// Recording controls
recordBtn.addEventListener('click', () => {
    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }
    isRecording = true;
    startTime = Date.now();
    recordedMelody = [];
    recordingStatus.innerText = 'Recording...';
    recordingStatus.classList.add('text-red-500');
    recordingStatus.classList.remove('text-gray-500');

    recordBtn.classList.add('opacity-50', 'cursor-not-allowed');
    recordBtn.disabled = true;
    stopBtn.classList.remove('opacity-50', 'cursor-not-allowed');
    stopBtn.disabled = false;
    saveBtn.classList.add('hidden');
});

stopBtn.addEventListener('click', () => {
    isRecording = false;
    recordingStatus.innerText = 'Stopped';
    recordingStatus.classList.remove('text-red-500');
    recordingStatus.classList.add('text-gray-500');

    stopBtn.classList.add('opacity-50', 'cursor-not-allowed');
    stopBtn.disabled = true;
    recordBtn.classList.remove('opacity-50', 'cursor-not-allowed');
    recordBtn.disabled = false;

    if (recordedMelody.length > 0) {
        saveBtn.classList.remove('hidden');
    }
});

// Save melody modal
saveBtn.addEventListener('click', () => {
    saveModal.classList.remove('hidden');
    melodyNameInput.focus();
});

cancelSaveBtn.addEventListener('click', () => {
    saveModal.classList.add('hidden');
    melodyNameInput.value = '';
});

confirmSaveBtn.addEventListener('click', async () => {
    const name = melodyNameInput.value.trim();
    if (!name) {
        alert('Please enter a name for your melody.');
        return;
    }

    try {
        const response = await fetch('/api/melodies', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name, data: recordedMelody })
        });

        if (response.ok) {
            saveModal.classList.add('hidden');
            melodyNameInput.value = '';
            saveBtn.classList.add('hidden');
            recordingStatus.innerText = 'Saved!';
            fetchMelodies();
        } else {
            console.error('Failed to save melody');
        }
    } catch (error) {
        console.error('Error saving melody:', error);
    }
});

// Fetch and play melodies
async function fetchMelodies() {
    try {
        const response = await fetch('/api/melodies');
        const melodies = await response.json();

        melodiesList.innerHTML = '';
        if (melodies.length === 0) {
            melodiesList.innerHTML = '<li class="py-4 text-center text-gray-500 italic">No saved melodies yet.</li>';
            return;
        }

        melodies.forEach(m => {
            const li = document.createElement('li');
            li.className = 'py-3 flex justify-between items-center';

            const nameSpan = document.createElement('span');
            nameSpan.className = 'font-medium text-gray-800';
            nameSpan.innerText = m.name;

            const playBtn = document.createElement('button');
            playBtn.className = 'text-indigo-600 hover:text-indigo-800 focus:outline-none';
            playBtn.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            `;
            playBtn.onclick = () => playMelody(m.id);

            li.appendChild(nameSpan);
            li.appendChild(playBtn);
            melodiesList.appendChild(li);
        });
    } catch (error) {
        console.error('Error fetching melodies:', error);
        melodiesList.innerHTML = '<li class="py-4 text-center text-red-500">Failed to load melodies.</li>';
    }
}

async function playMelody(id) {
    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }

    try {
        const response = await fetch(`/api/melodies/${id}`);
        const data = await response.json();
        const melody = JSON.parse(data.data);

        if (!melody || melody.length === 0) return;

        recordingStatus.innerText = `Playing: ${data.name}...`;

        melody.forEach(event => {
            setTimeout(() => {
                if (event.action === 'down') {
                    playNote(event.note, event.freq, event.timestamp);
                } else if (event.action === 'up') {
                    stopNote(event.note, event.timestamp);
                }
            }, event.timestamp);
        });

        // Reset status after playing
        const lastEvent = melody[melody.length - 1];
        setTimeout(() => {
            recordingStatus.innerText = 'Ready';
        }, lastEvent.timestamp + 1000);

    } catch (error) {
        console.error('Error playing melody:', error);
    }
}

// Initial setup
renderKeyboard();
fetchMelodies();
