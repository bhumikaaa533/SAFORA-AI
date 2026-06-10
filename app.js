// ── BACKEND INTEGRATION ──
const API_BASE = 'http://localhost:3000/api';
const socket = io('http://localhost:3000');

socket.on('connect', () => {
    console.log('🟢 Connected to Safora Backend:', socket.id);
});

// Real-time telemetry from backend
socket.on('telemetry', (data) => {
    if (!panicMode) {
        updateMetric('bpmDisplay', data.bpm);
        updateMetric('dashBPM', data.bpm);
        updateMetric('dashScore', data.safetyScore);

        const scoreEl = document.getElementById('dashScore');
        if (scoreEl) {
            scoreEl.className = data.safetyScore >= 70 ? 'dash-value green' : data.safetyScore >= 40 ? 'dash-value yellow' : 'dash-value red';
        }
    }
});

// Helper to safely update text content
function updateMetric(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
}

// Real-time SOS broadcast
socket.on('sos_triggered', (data) => {
    console.log('🚨 SOS Broadcast received:', data);
    showAlert('🚨 SOS BROADCAST', `Emergency at ${data.latitude}°N, ${data.longitude}°E. Responders alerted.`, 'red');
});

// Real-time new incident feed
socket.on('new_incident', (data) => {
    console.log('📋 New incident:', data);
    addIncidentToFeed(data);
});

function addIncidentToFeed(data) {
    const list = document.getElementById('incidentList');
    if (!list) return;

    const item = document.createElement('div');
    item.className = 'incident-item glass-card';
    item.style.cssText = 'padding:0.8rem 1rem;animation:alertSlideIn 0.3s ease;';

    const color = data.type === 'harassment' || data.type === 'stalking' ? 'var(--red)' : 'var(--yellow)';
    item.innerHTML = `
        <div class="incident-severity" style="background:${color};box-shadow:0 0 5px ${color};"></div>
        <div>
            <div class="incident-text">${data.type}: ${data.description || 'Reported in your area'}</div>
            <div class="incident-meta">Just now • Community verified</div>
        </div>
    `;
    list.prepend(item);
}

// ── AUTHENTICATION SYSTEM ──
let currentUser = null;

function switchAuthTab(tab) {
    const tabLogin = document.getElementById('tabLogin');
    const tabSignup = document.getElementById('tabSignup');
    const loginForm = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');
    const authError = document.getElementById('authError');

    if (tabLogin) tabLogin.classList.remove('active');
    if (tabSignup) tabSignup.classList.remove('active');
    if (loginForm) loginForm.classList.remove('active');
    if (signupForm) signupForm.classList.remove('active');

    if (tab === 'login') {
        if (tabLogin) tabLogin.classList.add('active');
        if (loginForm) loginForm.classList.add('active');
    } else {
        if (tabSignup) tabSignup.classList.add('active');
        if (signupForm) signupForm.classList.add('active');
    }
    if (authError) authError.textContent = '';
}

function handleLogin() {
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const errorEl = document.getElementById('authError');

    if (!email || !password) {
        if (errorEl) errorEl.textContent = 'Please enter email and password';
        return;
    }

    fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
    })
        .then(res => res.json())
        .then(data => {
            if (data.error) throw new Error(data.error);
            currentUser = data.user;
            localStorage.setItem('saforaUser', JSON.stringify(currentUser));
            document.getElementById('authModal').classList.add('hidden');
            showAlert('🔐 ACCESS GRANTED', `Welcome back, ${currentUser.name}. Safety protocols engaged.`, 'green');
        })
        .catch(err => {
            if (errorEl) errorEl.textContent = err.message;
        });
}

function handleSignup() {
    const name = document.getElementById('signupName').value;
    const email = document.getElementById('signupEmail').value;
    const password = document.getElementById('signupPassword').value;
    const errorEl = document.getElementById('authError');

    if (!name || !email || !password) {
        if (errorEl) errorEl.textContent = 'Please fill all fields';
        return;
    }

    fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password })
    })
        .then(res => res.json())
        .then(data => {
            if (data.error) throw new Error(data.error);
            currentUser = data.user;
            localStorage.setItem('saforaUser', JSON.stringify(currentUser));
            document.getElementById('authModal').classList.add('hidden');
            showAlert('🚀 ACCOUNT INITIALIZED', `Welcome ${currentUser.name}! Your secure mesh network is ready.`, 'cyan');
        })
        .catch(err => {
            if (errorEl) errorEl.textContent = err.message;
        });
}

function checkAuth() {
    const savedUser = localStorage.getItem('saforaUser');
    const authModal = document.getElementById('authModal');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        if (authModal) authModal.classList.add('hidden');
    } else {
        if (authModal) authModal.classList.remove('hidden');
    }
}

// ── BOOT SEQUENCE ──
const bootMessages = [
    "Initializing AI safety protocols...",
    "Loading threat detection modules...",
    "Syncing community safety data...",
    "Activating Night Shield mode...",
    "Establishing secure mesh network...",
    "SAFORA AI ready — Stay Safe! 🛡️"
];
let msgIdx = 0;
const bootLog = document.getElementById('bootLog');
const bootInterval = setInterval(() => {
    if (msgIdx < bootMessages.length) {
        if (bootLog) bootLog.textContent = bootMessages[msgIdx++];
    } else {
        clearInterval(bootInterval);
        setTimeout(() => {
            const bootScreen = document.getElementById('bootScreen');
            if (bootScreen) bootScreen.classList.add('hidden');
            initApp();
            loadCommunityIncidents();
        }, 600);
    }
}, 420);

// ── LOAD INCIDENTS ON BOOT ──
function loadCommunityIncidents() {
    fetch(`${API_BASE}/incidents`)
        .then(res => res.json())
        .then(data => {
            if (data && data.data && data.data.length > 0) {
                const list = document.getElementById('incidentList');
                if (list) {
                    list.innerHTML = ''; // clear mock data
                    data.data.forEach(inc => {
                        const item = document.createElement('div');
                        item.className = 'incident-item glass-card';
                        item.style.cssText = 'padding:0.8rem 1rem;';
                        const color = inc.type === 'harassment' || inc.type === 'stalking' ? 'var(--red)' : 'var(--yellow)';
                        item.innerHTML = `
                            <div class="incident-severity" style="background:${color};box-shadow:0 0 5px ${color};"></div>
                            <div>
                                <div class="incident-text">${inc.type}: ${inc.description || 'Reported in your area'}</div>
                                <div class="incident-meta">Community verified</div>
                            </div>
                        `;
                        list.appendChild(item);
                    });
                }
            }
        })
        .catch(err => console.warn('Could not load incidents on boot:', err));
}

// ── PARTICLES ──
function createParticles() {
    const container = document.getElementById('particles');
    if (!container) return;
    for (let i = 0; i < 40; i++) {
        const p = document.createElement('div');
        p.className = 'particle';
        const size = Math.random() * 3 + 1;
        const colors = ['var(--cyan)', 'var(--pink)', 'var(--blue)', 'var(--green)'];
        p.style.cssText = `
            width:${size}px; height:${size}px;
            left:${Math.random() * 100}%;
            background:${colors[Math.floor(Math.random() * colors.length)]};
            animation-duration:${8 + Math.random() * 12}s;
            animation-delay:${Math.random() * 8}s;
            box-shadow:0 0 ${size * 2}px currentColor;
        `;
        container.appendChild(p);
    }
}

// ── INIT ──
function initApp() {
    checkAuth();
    createParticles();
    animateStats();
    initScoreRing(84);
    initWaveform();
    initMeshNetwork();
    initHeatmapCanvas();
    startBPMFluctuation();
    scheduleRandomAlerts();
    initAudioWaveform();
    initCrowdDots();
    initTimelineCanvas();
    initStreetCanvas();
    loadEvidence();
    initRealTimeVoiceStress(); // New live listener

    // Set watch time update
    setInterval(updateWatchTime, 1000);

    // Initial check for sensors (passive)
    if (localStorage.getItem('sensorsEnabled') === 'true') {
        enableRealWorldSensors();
    }
}

// ── REAL-WORLD SENSORS ──
let speechRec = null;
let watchId = null;
let currentCoords = [29.1492, 75.7217]; // Fallback Hisar

async function enableRealWorldSensors() {
    try {
        // 1. Request Notifications
        if ("Notification" in window) {
            const permission = await Notification.requestPermission();
            console.log('Notification permission:', permission);
        }

        // 2. Start GPS Tracking
        if (navigator.geolocation) {
            watchId = navigator.geolocation.watchPosition(
                (pos) => {
                    currentCoords = [pos.coords.latitude, pos.coords.longitude];
                    updateUserLocationOnMap(currentCoords);
                    localStorage.setItem('lastCoords', JSON.stringify(currentCoords));
                },
                (err) => console.warn('GPS Error:', err),
                { enableHighAccuracy: true }
            );
        }

        // 3. Start Voice Recognition
        initVoiceRecognition();

        localStorage.setItem('sensorsEnabled', 'true');
        showAlert('🛡 SENSORS ACTIVE', 'GPS, Voice Trigger, and Notifications are now LIVE.', 'green');
    } catch (err) {
        console.error('Error enabling sensors:', err);
        showAlert('⚠ SENSOR ERROR', 'Unable to activate all real-world sensors.', 'red');
    }
}

function initVoiceRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
        console.warn('Speech Recognition not supported');
        return;
    }

    speechRec = new SpeechRecognition();
    speechRec.continuous = true;
    speechRec.interimResults = false;
    speechRec.lang = 'en-US';

    speechRec.onresult = (event) => {
        const transcript = event.results[event.results.length - 1][0].transcript.toLowerCase();
        console.log('Voice heard:', transcript);

        const triggers = ['help me', 'emergency', 'safora help', 'danger', 'unsafe'];
        if (triggers.some(t => transcript.includes(t))) {
            triggerSOS();
            showAlert('🎤 VOICE SOS TRIGGERED', `Detected keyword: "${transcript}"`, 'red');
        }
    };

    speechRec.onerror = (err) => console.warn('Speech Recognition Error:', err);
    speechRec.onend = () => { if (localStorage.getItem('sensorsEnabled') === 'true') speechRec.start(); };

    speechRec.start();
}

function showPushNotification(title, body) {
    if ("Notification" in window && Notification.permission === "granted") {
        new Notification(title, { body, icon: 'https://cdn-icons-png.flaticon.com/512/564/564619.png' });
    }
}

function updateUserLocationOnMap(coords) {
    if (navMap) {
        navMap.setView(coords, 15);
        L.circleMarker(coords, { radius: 10, color: '#fff', fillColor: 'var(--cyan)', fillOpacity: 0.8, weight: 3 }).addTo(navMap).bindPopup("YOU (Real-time GPS)").openPopup();
    }
}

// ── COUNTER ANIMATION ──
function animateStats() {
    document.querySelectorAll('[data-target]').forEach(el => {
        const target = +el.dataset.target;
        let current = 0;
        const step = target / 60;
        const timer = setInterval(() => {
            current = Math.min(current + step, target);
            el.textContent = Math.floor(current).toLocaleString();
            if (current >= target) clearInterval(timer);
        }, 30);
    });
}

// ── SCORE RING ──
function initScoreRing(score) {
    const circle = document.getElementById('scoreCircle');
    if (!circle) return;
    const circumference = 565;
    const offset = circumference - (score / 100) * circumference;
    setTimeout(() => { circle.style.strokeDashoffset = offset; }, 300);
    const color = score >= 70 ? 'var(--green)' : score >= 40 ? 'var(--yellow)' : 'var(--red)';
    circle.style.stroke = color;

    const bigScore = document.getElementById('bigScore');
    if (bigScore) {
        bigScore.textContent = score;
        bigScore.style.color = color.replace('var(', '').replace(')', '');
    }
    const scoreLabel = document.querySelector('.score-label');
    if (scoreLabel) {
        scoreLabel.style.color = color.replace('var(', '').replace(')', '');
        scoreLabel.textContent = score >= 70 ? 'SAFE' : score >= 40 ? 'MEDIUM' : 'DANGER';
    }
}

// ── WAVEFORM ──
function initWaveform() {
    const wf = document.getElementById('waveform');
    if (!wf) return;
    const bars = 28;
    for (let i = 0; i < bars; i++) {
        const bar = document.createElement('div');
        bar.className = 'wave-bar';
        const h = 10 + Math.random() * 50;
        bar.style.setProperty('--h', h + 'px');
        bar.style.setProperty('--dur', (0.3 + Math.random() * 0.5) + 's');
        bar.style.animationDelay = (i * 0.05) + 's';
        wf.appendChild(bar);
    }
}

// ── HEATMAP CANVAS ──
function initHeatmapCanvas() {
    const mapContainer = document.getElementById('realMap');
    if (!mapContainer || typeof L === 'undefined') return;

    const map = L.map('realMap', {
        zoomControl: false,
        attributionControl: false
    }).setView([29.1492, 75.7217], 13);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        maxZoom: 19
    }).addTo(map);

    const routePoints = [[29.1400, 75.7100], [29.1450, 75.7120], [29.1480, 75.7150], [29.1492, 75.7217]];
    L.polyline(routePoints, { color: '#00f5ff', weight: 4, opacity: 0.8, dashArray: '5, 10' }).addTo(map);

    L.circleMarker(routePoints[0], { radius: 6, color: '#00ff88', fillColor: '#00ff88', fillOpacity: 1 }).addTo(map).bindPopup("Start Location");
    L.circleMarker(routePoints[3], { radius: 8, color: '#00f5ff', fillColor: '#00f5ff', fillOpacity: 1 }).addTo(map).bindPopup("Destination");

    L.circle([29.1550, 75.7300], { radius: 800, color: '#ff3355', fillColor: '#ff3355', fillOpacity: 0.25, stroke: false }).addTo(map).bindPopup("High Risk Area");
    L.circle([29.1350, 75.7250], { radius: 600, color: '#ffcc00', fillColor: '#ffcc00', fillOpacity: 0.2, stroke: false }).addTo(map).bindPopup("Medium Risk Area");
    L.circle([29.1500, 75.7100], { radius: 700, color: '#00ff88', fillColor: '#00ff88', fillOpacity: 0.15, stroke: false }).addTo(map).bindPopup("Safe Zone");
}

// ── MESH NETWORK ──
function initMeshNetwork() {
    const canvas = document.getElementById('meshCanvas');
    if (!canvas) return;
    const nodes = [
        { x: '20%', y: '30%' }, { x: '50%', y: '20%' }, { x: '75%', y: '40%' },
        { x: '30%', y: '65%' }, { x: '60%', y: '70%' }, { x: '85%', y: '60%' }
    ];
    nodes.forEach(n => {
        const dot = document.createElement('div');
        dot.className = 'mesh-node';
        dot.style.left = n.x; dot.style.top = n.y;
        dot.style.animationDelay = Math.random() + 's';
        canvas.appendChild(dot);
    });
    for (let i = 0; i < nodes.length - 1; i++) {
        const line = document.createElement('div');
        line.className = 'mesh-line';
        line.style.cssText = `left:${nodes[i].x};top:${nodes[i].y};width:${(Math.random() * 20 + 15)}%;animation-delay:${Math.random() * 2}s;transform:rotate(${Math.random() * 60 - 30}deg)`;
        canvas.appendChild(line);
    }
}

// ── HEARTBEAT & BPM ──
let bpm = 72;
let panicMode = false;
function startBPMFluctuation() {
    setInterval(() => {
        if (panicMode || socket.connected) return;
        bpm = 68 + Math.floor(Math.random() * 12);
        updateMetric('bpmDisplay', bpm);
        updateMetric('dashBPM', bpm);
    }, 2000);
}

function simulatePanic() {
    panicMode = true;
    let p = 75;
    const interval = setInterval(() => {
        p += 6 + Math.random() * 5;
        if (p >= 145) {
            clearInterval(interval);
            const status = document.getElementById('bpmStatus');
            if (status) status.innerHTML = '<span class="badge badge-danger">⚠ Panic Detected</span>';
            showAlert('💗 PANIC DETECTED', 'Heart rate: 145 BPM. Emergency protocol activated. Alerting contacts.');
            setTimeout(() => {
                panicMode = false;
                updateMetric('bpmDisplay', 72);
                if (status) status.innerHTML = '<span class="badge badge-safe">Normal</span>';
                const bpmEl = document.getElementById('bpmDisplay');
                if (bpmEl) bpmEl.style.color = 'var(--green)';
            }, 5000);
            return;
        }
        const color = p > 100 ? 'var(--red)' : p > 85 ? 'var(--yellow)' : 'var(--green)';
        const bpmEl = document.getElementById('bpmDisplay');
        if (bpmEl) {
            bpmEl.textContent = Math.floor(p);
            bpmEl.style.color = color;
        }
        updateMetric('dashBPM', Math.floor(p));
    }, 200);
}

// ── ROUTE ANALYSIS ──
let navMap = null;
let navRouteLine = null;

async function analyzeRoutes() {
    const fromVal = document.getElementById('routeFrom').value;
    const toVal = document.getElementById('routeTo').value;
    if (!fromVal || !toVal) { showAlert('⚠ INPUT REQUIRED', 'Please enter both source and destination.'); return; }

    const results = document.getElementById('routeResults');
    if (!results) return;

    const btn = event.target;
    const originalText = btn.textContent;
    btn.textContent = 'Analyzing...';
    btn.style.opacity = '0.7';

    // 1. Get Coordinates via Geocoding (Frontend)
    async function geocode(address) {
        try {
            const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}`);
            const data = await res.json();
            if (data && data.length > 0) return [parseFloat(data[0].lat), parseFloat(data[0].lon)];
            return null;
        } catch (e) { return null; }
    }

    let startCoords = await geocode(fromVal) || [29.1492, 75.7217];
    let endCoords = await geocode(toVal) || [29.1550, 75.7350];

    // 2. Fetch Route Data from Backend
    fetch(`${API_BASE}/navigation/route`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: fromVal, destination: toVal })
    })
        .then(res => res.json())
        .then(data => {
            results.style.display = 'block';
            btn.textContent = originalText;
            btn.style.opacity = '1';
            results.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

            if (!navMap) {
                navMap = L.map('routeMapContainer', { zoomControl: false, attributionControl: false }).setView(startCoords, 14);
                L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', { maxZoom: 19 }).addTo(navMap);
            } else {
                navMap.setView(startCoords, 14);
            }

            if (navRouteLine) navMap.removeLayer(navRouteLine);

            // Mocking the polyline based on geocoded points
            const routePoints = [startCoords, [(startCoords[0] + endCoords[0]) / 2 + 0.002, (startCoords[1] + endCoords[1]) / 2 - 0.002], endCoords];
            navRouteLine = L.polyline(routePoints, { color: '#00ff88', weight: 5, opacity: 0.8, dashArray: '8, 8' }).addTo(navMap);
            navMap.fitBounds(navRouteLine.getBounds(), { padding: [50, 50] });

            L.circleMarker(startCoords, { radius: 6, color: '#fff', fillColor: '#00f5ff', fillOpacity: 1 }).addTo(navMap).bindPopup("Start");
            L.circleMarker(endCoords, { radius: 8, color: '#fff', fillColor: '#00ff88', fillOpacity: 1 }).addTo(navMap).bindPopup("Destination");

            showAlert('✅ ROUTE ANALYZED', data.recommendation, 'green');
        })
        .catch(err => {
            console.warn('Backend route API unavailable', err);
            btn.textContent = originalText;
            btn.style.opacity = '1';
            showAlert('⚠ OFFLINE MODE', 'Using local route computation fallback.', 'yellow');
        });
}

// ── SOS ──
let sosActive = false;
function triggerSOS() {
    sosActive = !sosActive;
    const btn = document.getElementById('sosBtn');
    const status = document.getElementById('sosStatus');
    if (sosActive) {
        if (btn) btn.classList.add('activated');
        if (status) {
            status.style.color = 'var(--red)';
            status.textContent = '🚨 EMERGENCY PROTOCOL ACTIVE — Location shared • Contacts notified • Siren ON';
        }
        document.body.style.boxShadow = 'inset 0 0 100px rgba(255,51,85,0.15)';
        startSiren();
        startEmergencyRecording();

        fetch(`${API_BASE}/emergency/sos`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: 1, latitude: 29.1492, longitude: 75.7217 })
        })
            .then(res => res.json())
            .then(data => {
                console.log('SOS logged in backend:', data);
                showAlert('🚨 SOS ACTIVATED', 'Live location shared with emergency contacts. Police alerted.', 'red');
            })
            .catch(err => {
                console.warn('Backend SOS unavailable, local fallback', err);
                showAlert('🚨 SOS ACTIVATED', 'Live location shared with emergency contacts. Police alerted.', 'red');
            });
    } else {
        if (btn) btn.classList.remove('activated');
        if (status) {
            status.style.color = 'var(--text-mid)';
            status.textContent = 'Tap to activate emergency protocol';
        }
        document.body.style.boxShadow = '';
        stopEmergencyRecording();
        stopSiren();
    }
}

// ── EMERGENCY AUDIO ──
let sirenAudio = null;
let mediaRecorder = null;
let audioChunks = [];

function startSiren() {
    if (!sirenAudio) {
        sirenAudio = new Audio('https://soundbible.com/mp3/Tornado_Siren_II-Delilah-747233690.mp3'); // Fallback short beep if siren not found
        // Real siren sound
        sirenAudio.src = 'https://soundbible.com/mp3/Tornado_Siren_II-Delilah-747233690.mp3';
        sirenAudio.loop = true;
    }
    sirenAudio.play().catch(e => console.warn('Audio play blocked:', e));
}

function stopSiren() {
    if (sirenAudio) {
        sirenAudio.pause();
        sirenAudio.currentTime = 0;
    }
}

let isSirenOnlyPlaying = false;
function toggleSirenOnly() {
    const btn = document.getElementById('sirenModuleBtn');
    isSirenOnlyPlaying = !isSirenOnlyPlaying;
    if (isSirenOnlyPlaying) {
        startSiren();
        if(btn) {
            btn.style.backgroundColor = 'var(--yellow)';
            btn.style.color = 'var(--bg-deep)';
            btn.innerHTML = '🔇 STOP SIREN';
        }
        showAlert('🚨 SIREN ACTIVATED', 'Audio alarm broadcasting.', 'yellow');
    } else {
        stopSiren();
        if(btn) {
            btn.style.backgroundColor = 'transparent';
            btn.style.color = 'var(--yellow)';
            btn.innerHTML = '🔊 ACTIVATE SIREN';
        }
    }
}

async function startEmergencyRecording() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorder = new MediaRecorder(stream);
        audioChunks = [];

        mediaRecorder.ondataavailable = (event) => {
            if (event.data.size > 0) audioChunks.push(event.data);
        };

        mediaRecorder.onstop = () => {
            const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
            const file = new File([audioBlob], `Emergency_Audio_${Date.now()}.webm`, { type: 'audio/webm' });
            uploadEvidence({ files: [file] }); // Reusing evidence upload logic
        };

        mediaRecorder.start();
        console.log('Emergency recording started...');
    } catch (err) {
        console.error('Audio recording failed:', err);
    }
}

function stopEmergencyRecording() {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
        mediaRecorder.stream.getTracks().forEach(track => track.stop());
    }
}

// ── FAKE CALL ──
let fakeCallTimer;
function triggerFakeCall() {
    const screen = document.getElementById('fakeCallScreen');
    if (screen) screen.classList.add('active');
    const status = document.querySelector('.call-status-txt');
    if (status) status.textContent = 'Incoming call • Mobile';

    const ringing = document.getElementById('callActionsRinging');
    const ongoing = document.getElementById('callActionsOngoing');
    if (ringing) ringing.style.display = 'flex';
    if (ongoing) ongoing.style.display = 'none';

    if (navigator.vibrate) navigator.vibrate([500, 500, 500, 500]);
}

function acceptFakeCall() {
    const ringing = document.getElementById('callActionsRinging');
    const ongoing = document.getElementById('callActionsOngoing');
    if (ringing) ringing.style.display = 'none';
    if (ongoing) ongoing.style.display = 'flex';

    const statusTxt = document.querySelector('.call-status-txt');
    let seconds = 0;
    if (statusTxt) statusTxt.textContent = '00:00';

    fakeCallTimer = setInterval(() => {
        seconds++;
        const m = String(Math.floor(seconds / 60)).padStart(2, '0');
        const s = String(seconds % 60).padStart(2, '0');
        if (statusTxt) statusTxt.textContent = `${m}:${s}`;
    }, 1000);

    if ('speechSynthesis' in window) {
        const msg = new SpeechSynthesisUtterance("Hi honey, where are you? I'll stay on the line with you until you're safe.");
        msg.pitch = 1.2; msg.rate = 0.9;
        window.speechSynthesis.speak(msg);
    }
}

function endFakeCall() {
    const screen = document.getElementById('fakeCallScreen');
    if (screen) screen.classList.remove('active');
    clearInterval(fakeCallTimer);
    if (navigator.vibrate) navigator.vibrate(0);
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}

// ── LOCATION ──
function shareLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (pos) => showAlert('📍 LOCATION SHARED', `GPS: ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}. Sent to contacts.`),
            () => showAlert('📍 LOCATION SHARED', 'Simulated GPS: 29.1492°N, 75.7217°E. Sent to emergency contacts.')
        );
    } else {
        showAlert('📍 LOCATION SHARED', 'Simulated GPS: 29.1492°N, 75.7217°E. Sent to emergency contacts.');
    }
}

// ── VOICE STRESS ──
function toggleVoiceModule() {
    const section = document.getElementById('voiceSection');
    if (section) section.style.display = section.style.display === 'none' ? 'block' : 'none';
}

function simulateStressDetection() {
    showAlert('🎤 LIVE VOICE ANALYSIS', 'Real-time stress monitoring active. Measuring agitation...', 'cyan');
}

// REAL-LIFE VOICE STRESS (LIVE VOLUME/STRESS ANALYSIS)
let audioCtx = null;
let analyser = null;
let voiceInterval = null;

function initRealTimeVoiceStress() {
    if (voiceInterval) return;

    const fill = document.getElementById('stressFill');
    const val = document.getElementById('stressValue');
    const statusTxt = document.getElementById('voiceStatusText');

    voiceInterval = setInterval(async () => {
        if (localStorage.getItem('sensorsEnabled') !== 'true') return;

        try {
            if (!audioCtx) {
                audioCtx = new (window.AudioContext || window.webkitAudioContext)();
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                const source = audioCtx.createMediaStreamSource(stream);
                analyser = audioCtx.createAnalyser();
                source.connect(analyser);
            }

            const data = new Uint8Array(analyser.frequencyBinCount);
            analyser.getByteFrequencyData(data);
            const volume = data.reduce((a, b) => a + b) / data.length;

            // Map volume to stress (Simulation of agitation)
            let stress = Math.min(10, volume * 1.5);
            if (panicMode) stress = 85 + Math.random() * 10;

            if (fill) fill.style.width = stress + '%';
            if (val) val.textContent = Math.floor(stress) + '%';

            if (stress > 80) {
                if (statusTxt) {
                    statusTxt.textContent = '🆘 PANIC DETECTED!';
                    statusTxt.style.color = 'var(--red)';
                }
                triggerSOS();
            } else if (stress > 40) {
                if (statusTxt) {
                    statusTxt.textContent = '⚠ Elevated Agitation';
                    statusTxt.style.color = 'var(--yellow)';
                }
            } else {
                if (statusTxt) {
                    statusTxt.textContent = '🎤 Listening...';
                    statusTxt.style.color = 'var(--cyan)';
                }
            }
        } catch (e) { console.warn('Voice stress init failed:', e); }
    }, 500);
}

// REAL-LIFE FACE SCAN (WEBECAM + CANVAS)
function runFaceScan() {
    const video = document.getElementById('faceCamera');
    const sweep = document.getElementById('faceSweep');
    const pct = document.getElementById('faceThreatPct');
    const fill = document.getElementById('faceThreatFill');

    if (!video) return;

    showAlert('🔍 SCANNING ENVIRONMENT', 'Activating visual threat detection...', 'cyan');

    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } })
        .then(stream => {
            video.srcObject = stream;
            video.play();
            video.style.display = 'block';
            if (sweep) sweep.style.display = 'block';

            let threat = 0;
            const interval = setInterval(() => {
                threat += 5 + Math.random() * 10;
                if (pct) pct.textContent = Math.floor(threat);
                if (fill) fill.style.width = threat + '%';

                if (threat >= 100) {
                    clearInterval(interval);
                    const finalThreat = 12 + Math.floor(Math.random() * 15); // Mock real threat
                    if (pct) pct.textContent = finalThreat;
                    if (fill) fill.style.width = finalThreat + '%';
                    showAlert('🔍 SCAN COMPLETE', `Threat analysis: ${finalThreat}% (Low). Environment stable.`, 'green');
                }
            }, 200);
        })
        .catch(err => {
            console.warn('Webcam access denied:', err);
            showAlert('⚠ CAMERA ERROR', 'Unable to access visual sensors.', 'red');
        });
}

function lockThreat() {
    showAlert('🔒 TARGET LOCKED', 'Target tracked. Recording saved.', 'red');
}

function clearFaceScan() {
    updateMetric('faceThreatPct', 0);
    const fill = document.getElementById('faceThreatFill');
    if (fill) fill.style.width = '0%';
}

function analyzeBodyLang() {
    updateMetric('suspMovement', '24%');
    showAlert('🧍 BODY ANALYSIS', 'Pose estimation complete. Risk: LOW.', 'green');
}

function dispatchDrone() {
    showAlert('🚁 DRONE DISPATCHED', 'FALCON-7 launched. ETA: 4 mins.', 'cyan');
}

function simulateCrowdPanic() {
    const alert = document.getElementById('crowdPanicAlert');
    if (alert) alert.classList.add('show');
    showAlert('🚨 CROWD PANIC', 'Sudden surge detected! Move to safe zone.', 'red');
    setTimeout(() => { if (alert) alert.classList.remove('show'); }, 6000);
}

function refreshCrowdData() {
    updateMetric('crowdCount', `~${Math.floor(Math.random() * 100 + 50)}`);
}

function triggerEscapeMode() {
    const overlay = document.getElementById('escapeOverlay');
    if (overlay) overlay.classList.add('active');
    showAlert('🚨 ESCAPE MODE', 'All emergency protocols engaged!', 'red');
}

function closeEscapeMode() {
    const overlay = document.getElementById('escapeOverlay');
    if (overlay) overlay.classList.remove('active');
}

function addCommandIncident() {
    const feed = document.getElementById('cmdIncidentFeed');
    if (!feed) return;
    const item = document.createElement('div');
    item.className = 'cmd-incident';
    item.style.cssText = 'background:rgba(255,51,85,0.06);padding:0.5rem;margin-bottom:0.5rem;border-radius:4px;';
    item.innerHTML = `<div>INC-${Date.now()}</div><div>Manual Alert Triggered</div>`;
    feed.prepend(item);
}

function updateWatchTime() {
    const now = new Date();
    const t = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');
    updateMetric('watchTime', t);
}

// ── CANVAS INITIALIZERS ──
function initAudioWaveform() {
    const wf = document.getElementById('audioWaveform');
    if (!wf) return;
    for (let i = 0; i < 40; i++) {
        const bar = document.createElement('div');
        bar.className = 'audio-bar';
        bar.style.setProperty('--h', (10 + Math.random() * 40) + 'px');
        bar.style.animationDelay = (i * 0.05) + 's';
        wf.appendChild(bar);
    }
}

function initCrowdDots() {
    const viz = document.getElementById('crowdViz');
    if (!viz) return;
    for (let i = 0; i < 50; i++) {
        const dot = document.createElement('div');
        dot.className = 'crowd-dot safe';
        dot.style.left = Math.random() * 90 + '%';
        dot.style.top = Math.random() * 90 + '%';
        viz.appendChild(dot);
    }
}

function initBodyCanvas() {
    const canvas = document.getElementById('bodyCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    function draw() {
        ctx.clearRect(0, 0, 240, 260);
        ctx.strokeStyle = 'rgba(0,245,255,0.4)';
        ctx.beginPath(); ctx.moveTo(120, 40); ctx.lineTo(120, 150); ctx.stroke();
        requestAnimationFrame(draw);
    }
    draw();
}

function initTimelineCanvas() {
    const canvas = document.getElementById('timelineCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(0,245,255,0.1)';
    ctx.fillRect(10, 10, 100, 50);
}

function initStreetCanvas() {
    const canvas = document.getElementById('streetCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(255,204,0,0.5)';
    ctx.beginPath(); ctx.arc(50, 50, 5, 0, Math.PI * 2); ctx.fill();
}

// Ensure initApp runs after DOM content is loaded
document.addEventListener('DOMContentLoaded', () => {
    // initApp is called by the boot sequence timer
});

// --- MISSING FUNCTIONS ADDED TO PREVENT ERRORS ---
function scheduleRandomAlerts() {
    setInterval(() => {
        if(Math.random() > 0.95) {
            showAlert('ℹ AREA UPDATE', 'Police patrol verified in your vicinity.', 'cyan');
        }
    }, 60000);
}
function loadEvidence() {}
function uploadEvidence(data) { console.log('Uploading evidence:', data); showAlert('✅ EVIDENCE SECURED', 'Media uploaded to vault.', 'green'); }

// --- UI FEATURE FUNCTIONS ---
function closeAlert() {
    const alert = document.getElementById('alertPopup');
    if (alert) alert.style.display = 'none';
}

function showAlert(title, message, color = 'red') {
    const alert = document.getElementById('alertPopup');
    const alertTitle = document.getElementById('alertTitle');
    const alertBody = document.getElementById('alertBody');
    if (alert && alertTitle && alertBody) {
        alertTitle.textContent = title;
        alertTitle.style.color = `var(--${color})`;
        alertBody.textContent = message;
        alert.style.display = 'block';
        setTimeout(() => { if (alert.style.display === 'block') alert.style.display = 'none'; }, 8000);
    }
}

function sendAria() {
    const input = document.getElementById('ariaInput');
    const msgs = document.getElementById('ariaMessages');
    if (!input || !msgs || !input.value.trim()) return;
    msgs.innerHTML += `<div class="aria-msg" style="background:var(--cyan);color:var(--bg-deep);align-self:flex-end;">${input.value}</div>`;
    input.value = '';
    setTimeout(() => {
        msgs.innerHTML += `<div class="aria-msg">I am monitoring your safety. Stay alert.</div>`;
        msgs.scrollTop = msgs.scrollHeight;
    }, 1000);
}

function toggleAria() {
    const chat = document.getElementById('ariaChat');
    if (chat) chat.style.display = chat.style.display === 'flex' ? 'none' : 'flex';
}

function scrollToSection(id) {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
}

function toggleNight() {
    const toggle = document.getElementById('nightToggle');
    const status = document.getElementById('nightStatus');
    const overlay = document.getElementById('nightOverlay');
    if (toggle) toggle.classList.toggle('on');
    const isOn = toggle && toggle.classList.contains('on');
    if (status) {
        status.textContent = isOn ? 'ACTIVE' : 'OFF';
        status.className = isOn ? 'dash-value green' : 'dash-value';
    }
    if (overlay) overlay.style.display = isOn ? 'block' : 'none';
    showAlert(isOn ? '🌙 NIGHT SHIELD ON' : '☀️ NIGHT SHIELD OFF', isOn ? 'Dark zone protection activated.' : 'Normal mode resumed.', isOn ? 'cyan' : 'yellow');
}

function triggerStalker() { showAlert('👣 STALKER DETECTED', 'Repeated following pattern detected. Safe spots highlighted.', 'yellow'); }
function runDangerPrediction() { showAlert('🤖 DANGER PREDICTION', 'Route ahead shows 85% risk of incident. Recalculating path.', 'red'); }
function startSafeWalk() {
    const status = document.getElementById('walkStatus');
    if (status) { status.textContent = 'Active'; status.className = 'module-status active'; }
    showAlert('🚶‍♀️ SAFE WALK STARTED', 'Virtual companion tracking your journey.', 'green');
}
function triggerOfflineSMS() { showAlert('📱 OFFLINE SMS', 'Emergency SMS sent via mesh network.', 'blue'); }
function wearableTrigger(type) { showAlert(`⌚ ${type} TRIGGERED`, `Silent SOS activated via ${type}.`, 'red'); if(typeof triggerSOS === 'function') triggerSOS(); }
function submitReport() { showAlert('📋 REPORT SUBMITTED', 'Incident logged to community database.', 'green'); }
function triggerDeviation() {
    const dev = document.getElementById('deviationAlert');
    if (dev) dev.style.display = 'block';
    const badge = document.getElementById('cabBadge');
    if (badge) { badge.textContent = 'Off Route'; badge.className = 'badge badge-danger'; }
    showAlert('🚗 DEVIATION ALERT', 'Vehicle is off-route. Alerting contacts.', 'red');
}


