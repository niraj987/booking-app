// Travel Buddy Logic - Enhanced
// 3D Scenes are now imported globally from 3d_scene.js

// --- AI Chatbot ---
class ChatBot {
    constructor() {
        this.toggleBtn = el('chat-toggle-btn');
        this.window = el('chat-window');
        this.closeBtn = el('close-chat-btn');
        this.input = el('chat-input');
        this.sendBtn = el('send-chat-btn');
        this.messages = el('chat-messages');
        
        if(this.toggleBtn) {
            this.toggleBtn.onclick = () => this.window.classList.remove('hidden');
            this.closeBtn.onclick = () => this.window.classList.add('hidden');
            this.sendBtn.onclick = () => this.handleSend();
            this.input.addEventListener('keypress', (e) => { if(e.key === 'Enter') this.handleSend(); });
        }
    }
    
    addMessage(text, isUser = false) {
        const div = document.createElement('div');
        div.className = `message ${isUser ? 'user-message' : 'bot-message'}`;
        div.textContent = text;
        this.messages.appendChild(div);
        this.messages.scrollTop = this.messages.scrollHeight;
    }
    
    handleSend() {
        const text = this.input.value.trim();
        if(!text) return;
        this.addMessage(text, true);
        this.input.value = '';
        
        setTimeout(() => {
            let response = "I'm still learning, but I can help with flight or bus bookings!";
            const lower = text.toLowerCase();
            if(lower.includes('hello') || lower.includes('hi')) response = "Hello! Where do you want to travel today?";
            else if(lower.includes('book') || lower.includes('ticket')) response = "You can book tickets by selecting the Bus, Flight, or Hotel tabs above.";
            else if(lower.includes('cancel') || lower.includes('refund')) response = "To cancel a booking, please visit the 'My Bookings' section. Refunds usually take 5-7 business days.";
            else if(lower.includes('contact') || lower.includes('help')) response = "You can reach our support at 1800-TRAVEL-BUDDY or email support@travelbuddy.com.";
            else if(lower.includes('cheap') || lower.includes('deal')) response = "I found some great deals! Check the 'Recommended' section in Flight Search for the best prices.";
            else if(lower.includes('flight')) response = "We have added details like terminal info, baggage allowance, and cancellation policies. Check them out!";
            this.addMessage(response);
        }, 1000);
    }
}

// --- Main App Logic ---
const API_BASE_URL = 'http://localhost:5000/api';
let busScene = null;
let planeScene = null;
let hotelScene = null;
let rainSystem = null;
let currentSeatId = null;

// Global Data Cache
let ALL_DATA = { buses: [], flights: [], hotels: [], foods: [], trains: [] };

// State
let selectedDestination = null;
let currentFlights = [];
let currentBuses = [];
let currentTrains = [];
const el = (id) => document.getElementById(id);
const show = (id) => el(id)?.classList.remove('hidden');
const hide = (id) => el(id)?.classList.add('hidden');

// ================= BOOKING FLOW =================

let _currentBookingAction = null;
let _currentAmount = 0;

function bookingWrapper(actionFunc, amount, itemName) {
    if(!checkLoginBeforeBooking()) return;
    _currentBookingAction = actionFunc;
    _currentAmount = amount;
    el('payment-amount-text').textContent = `₹${amount}`; // Changed to textContent
    
    // Show free cancellation toggle only for travel (not food/hotel)
    if(itemName.toLowerCase().includes('flight') || itemName.toLowerCase().includes('bus') || itemName.toLowerCase().includes('train')) {
        show('free-cancel-container');
        el('free-cancel-check').checked = false;
        el('free-cancel-check').onchange = (e) => {
            let total = parseFloat(amount);
            if(e.target.checked) total += 50;
            el('payment-amount-text').textContent = `₹${total}`;
            _currentAmount = total;
        };
    } else {
        hide('free-cancel-container');
    }
    
    show('payment-modal');
    el('confirm-pay-btn').onclick = () => processPayment(_currentAmount, _currentBookingAction);
    el('close-payment').onclick = () => hide('payment-modal');
}
function selectPayment(e, m) { 
    document.querySelectorAll('.payment-option').forEach(o => o.classList.remove('selected')); 
    e.classList.add('selected'); 
    e.dataset.method = m;
}
async function processPayment(amount, cb) {
    const selected = document.querySelector('.payment-option.selected');
    const method = selected ? selected.dataset.method : 'card';
    
    if (method === 'wallet') {
        const user = JSON.parse(localStorage.getItem('user'));
        if(!user) return alert("Please login first");
        
        // Check wallet balance
        const res = await fetchData(`/wallet/${user.username}`);
        if(parseFloat(res.wallet_balance || 0) < parseFloat(amount)) {
            return alert(`Insufficient Wallet Balance. You have ₹${res.wallet_balance || 0}, need ₹${amount}`);
        }
        
        // Deduct
        const deductRes = await postData('/wallet/deduct', { username: user.username, amount: amount });
        if(deductRes.error) return alert(deductRes.error);
    }
    
    const btn = el('confirm-pay-btn'); const s = btn.querySelector('.spinner'); const t = btn.querySelector('span');
    btn.disabled = true; t.textContent = "Processing..."; s.style.display = "block";
    setTimeout(() => { s.style.display="none"; t.textContent="Payment Successful!"; btn.style.background="#27ae60"; setTimeout(() => { hide('payment-modal'); btn.disabled=false; t.textContent="Pay Now"; cb(); }, 800); }, 2000);
}

document.addEventListener('DOMContentLoaded', async () => {
    await initializeData(); // Fetch all data first for dropdowns
    checkAuth();
    setupNav();
    setupButtons();
    setupTheme(); // New theme logic
    new ChatBot();
    
    // Init global effects
    if(window.RainSystem) rainSystem = new RainSystem('rain-container');
    
    window.selectPayment = selectPayment; 
    window.sortFlights = sortFlights;
});

function setupTheme() {
    const btn = el('theme-toggle-btn');
    const isDark = localStorage.getItem('theme') === 'dark';
    if(isDark) document.body.classList.add('dark-theme');
    
    btn.onclick = () => {
        document.body.classList.toggle('dark-theme');
        localStorage.setItem('theme', document.body.classList.contains('dark-theme') ? 'dark' : 'light');
    };
}

async function fetchData(endpoint) {
    try { const res = await fetch(`${API_BASE_URL}${endpoint}`, { cache: 'no-store' }); if(res.ok) return await res.json(); } catch(e) { console.error(e); } return [];
}

async function postData(endpoint, data) {
    try {
        const res = await fetch(`${API_BASE_URL}${endpoint}`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
        });
        return await res.json();
    } catch(e) { console.error(e); return { error: e }; }
}

// Fallback City List
const CITIES = [
    "Delhi", "Mumbai", "Bangalore", "Hyderabad", "Chennai", "Kolkata", "Ahmedabad", "Pune", "Goa", "Jaipur", 
    "Lucknow", "Kochi", "Guwahati", "Thiruvananthapuram", "Bhubaneswar", "Kozhikode", "Indore", "Coimbatore", 
    "Nagpur", "Patna", "Visakhapatnam", "Bhopal", "Surat", "Ludhiana", "Agra", "Varanasi", "Amritsar", 
    "Srinagar", "Port Blair", "Ranchi", "Chandigarh", "Dehradun", "Udaipur", "Mangalore", "Trichy", 
    "Madurai", "Vadodara", "Raipur", "Jodhpur", "Gwalior", "Nashik", "Aurangabad", "Vijayawada", "Tirupati", 
    "Hampi", "Mysore", "Shimla", "Manali", "Darjeeling", "Gangtok", "Jaisalmer", "Rishikesh", "Haridwar"
];

const HOTEL_LOCATIONS = [
    "Goa", "Jaipur", "Udaipur", "Manali", "Shimla", "Munnar", "Alleppey", "Coorg", "Ooty", "Pondicherry",
    "Rishikesh", "Haridwar", "Varanasi", "Agra", "Jaisalmer", "Jodhpur", "Pushkar", "Amritsar", "Darjeeling",
    "Gangtok", "Lonavala", "Mahabaleshwar", "Kodaikanal", "Andaman and Nicobar Islands", "Lakshadweep"
];


async function initializeData() {
    console.log("Initializing Data...");
    // Pre-fill with static list first so UI is never empty
    populateDropdowns(true); // true = use static CITIES

    ALL_DATA.buses = await fetchData('/buses');
    ALL_DATA.flights = await fetchData('/flights');
    ALL_DATA.hotels = await fetchData('/hotels');
    ALL_DATA.foods = await fetchData('/foods');
    ALL_DATA.trains = await fetchData('/trains');
    
    // Re-fill with dynamic data if available
    if(ALL_DATA.buses.length || ALL_DATA.flights.length || ALL_DATA.hotels.length || ALL_DATA.trains.length) {
        populateDropdowns(false); 
    }
}

function getUniqueValues(data, key) {
    if(!data || data.length === 0) return [];
    const values = new Set();
    data.forEach(item => {
        if(item[key]) values.add(item[key].trim());
    });
    return Array.from(values).sort();
}

function populateDropdowns(useStatic = false) {
    if (useStatic) {
        CITIES.forEach(c => {
            if(el('source-select')) el('source-select').innerHTML += `<option value="${c}">${c}</option>`;
            if(el('dest-select')) el('dest-select').innerHTML += `<option value="${c}" ${c==='Mumbai'?'selected':''}>${c}</option>`;
            if(el('train-src-select')) el('train-src-select').innerHTML += `<option value="${c}">${c}</option>`;
            if(el('train-dest-select')) el('train-dest-select').innerHTML += `<option value="${c}" ${c==='Mumbai'?'selected':''}>${c}</option>`;
            if(el('flight-src-select')) el('flight-src-select').innerHTML += `<option value="${c}">${c}</option>`;
            if(el('flight-dest-select')) el('flight-dest-select').innerHTML += `<option value="${c}" ${c==='Mumbai'?'selected':''}>${c}</option>`;
        });
        
        HOTEL_LOCATIONS.forEach(l => {
            if(el('hotel-loc-select')) el('hotel-loc-select').innerHTML += `<option value="${l}">${l}</option>`;
        });
    } else {
        // Dynamic population from ALL_DATA
        const srcSet = new Set(), destSet = new Set(), hotelSet = new Set(), trainSrcSet = new Set(), trainDestSet = new Set();
        
        ALL_DATA.buses.forEach(b => { srcSet.add(b.source); destSet.add(b.destination); });
        ALL_DATA.flights.forEach(f => { srcSet.add(f.source); destSet.add(f.destination); });
        ALL_DATA.trains.forEach(t => { trainSrcSet.add(t.source); trainDestSet.add(t.destination); });
        ALL_DATA.hotels.forEach(h => hotelSet.add(h.location.split(',')[0].trim())); // Take first part of location
        
        const populateSelect = (id, set, allOption=false) => {
            const elNode = el(id);
            if(!elNode) return;
            elNode.innerHTML = allOption ? '<option value="All">Anywhere</option>' : '';
            [...set].sort().forEach(item => {
                elNode.innerHTML += `<option value="${item}">${item}</option>`;
            });
        };
        
        populateSelect('source-select', srcSet);
        populateSelect('dest-select', destSet);
        populateSelect('train-src-select', trainSrcSet);
        populateSelect('train-dest-select', trainDestSet);
        populateSelect('flight-src-select', srcSet, true);
        populateSelect('flight-dest-select', destSet, true);
        populateSelect('hotel-loc-select', hotelSet, true);
    }
}


function fillSelect(id, items, defaultVal, addAll = false) {
    const sel = el(id);
    if (!sel) return;
    sel.innerHTML = '';
    if (addAll) {
        const o = document.createElement('option'); o.value = 'All'; o.textContent = 'Anywhere'; sel.appendChild(o);
    }
    items.forEach(i => {
        const o = document.createElement('option'); o.value = i; o.textContent = i; sel.appendChild(o);
    });
    // Try to set default if exists, else first
    if(items.includes(defaultVal)) sel.value = defaultVal;
}

function checkLoginBeforeBooking() {
    const userStr = localStorage.getItem('user');
    if (!userStr) { alert("Login required."); window.location.href = 'login.html'; return false; }
    return true;
}

function checkAuth() {
    const userStr = localStorage.getItem('user');
    if (userStr) {
        const user = JSON.parse(userStr);
        el('username-span').textContent = user.username.split('@')[0];
        show('user-display'); hide('login-btn'); hide('register-btn'); show('my-bookings-btn'); 
        
        // Setup Profile Button
        if(el('profile-btn')) {
            el('profile-btn').onclick = async () => {
                el('profile-name').textContent = user.username;
                el('profile-email').textContent = user.email || (user.mobile ? 'Mobile: ' + user.mobile : '');
                
                const res = await fetchData(`/wallet/${user.username}`);
                const bal = res.wallet_balance || 0;
                el('profile-wallet-bal').textContent = `₹${parseFloat(bal).toFixed(2)}`;
                show('profile-modal');
            };
        }
        
        if(el('close-profile')) el('close-profile').onclick = () => hide('profile-modal');
        
        if(el('add-money-btn')) {
            el('add-money-btn').onclick = async () => {
                const amt = el('add-wallet-amount').value;
                if(!amt || amt <= 0) return alert("Enter valid amount");
                const res = await postData('/wallet/add', { username: user.username, amount: amt });
                if(res.error) return alert(res.error);
                alert(`Added ₹${amt} to your wallet!`);
                el('add-wallet-amount').value = '';
                el('profile-btn').click(); // Refresh
            };
        }
    }
    el('logout-btn').addEventListener('click', () => { localStorage.removeItem('user'); window.location.reload(); });
}

function setupNav() {
    ['bus', 'train', 'flight', 'hotel', 'food', 'history'].forEach(tab => {
        const btn = document.querySelector(`[data-tab="${tab}"]`);
        if(btn) btn.addEventListener('click', () => {
            document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
            if(tab !== 'history') btn.classList.add('active'); // keep active state except search/history
            document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));
            show(`${tab}-section`);
            
            if (tab === 'hotel' && selectedDestination && selectedDestination !== 'All') {
                // Try to match hotel location
                const opts = el('hotel-loc-select').options;
                let found = false;
                for(let i=0; i<opts.length; i++) {
                    // Fuzzy match
                    if(opts[i].value.toLowerCase().includes(selectedDestination.toLowerCase())) { 
                        el('hotel-loc-select').value = opts[i].value; 
                        found = true; 
                        break; 
                    }
                }
                if(found) el('load-hotels-btn').click();
            }
            if(tab === 'food') { el('load-foods-btn').click(); }
            // 3D Scene Initialization
            if(tab === 'flight' && !planeScene) setTimeout(() => { if(!planeScene && window.PlaneScene) planeScene = new PlaneScene('plane-canvas'); }, 100);
            if(tab === 'hotel' && !hotelScene) setTimeout(() => { if(!hotelScene && window.HotelScene) hotelScene = new HotelScene('hotel-canvas'); show('hotel-visual'); }, 100);
            
            if(tab === 'history') loadHistory();
        });
    });
    el('login-btn').onclick = () => window.location.href = 'login.html';
    el('register-btn').onclick = () => window.location.href = 'register.html';
}

function setupButtons() {
    setupSearchInteractions();
    setupSupportInteractions();
    el('back-bus-btn').onclick = () => { hide('bus-booking-container'); show('bus-list'); };
    
    el('load-flights-btn').onclick = async () => {
        const src = el('flight-src-select').value;
        const dst = el('flight-dest-select').value;
        const travelDate = el('flight-date').value;
        if(dst !== 'All') selectedDestination = dst;
        el('load-flights-btn').textContent = "Scanning Skies...";
        
        let qs = `?source=${encodeURIComponent(src)}&destination=${encodeURIComponent(dst)}`;
        if (travelDate) qs += `&date=${encodeURIComponent(travelDate)}`;
        let flights = await fetchData(`/flights${qs}`);
        
        currentFlights = flights; renderFlights(flights);
        el('load-flights-btn').textContent = "Search Flights";
        show('flight-visual'); if(!planeScene) planeScene = new PlaneScene('plane-canvas');
        if(flights.length > 0) {
            renderRecommendation(flights, 'Flight');
        } else { hide('flight-recommendation'); }
    };

    el('load-hotels-btn').onclick = async () => {
        const loc = el('hotel-loc-select').value; // Keep original case for log
        const locLower = loc.toLowerCase();
        const checkinDate = el('hotel-date') ? el('hotel-date').value : null;
        
        console.log(`Searching hotels. Selected: ${loc}`);
        el('load-hotels-btn').textContent = "Finding Stays...";
        
        let hotels = ALL_DATA.hotels.length ? ALL_DATA.hotels : await fetchData('/hotels');
        console.log(`Total hotels loaded: ${hotels.length}`);

        if (locLower !== 'all') {
            hotels = hotels.filter(h => h.location.toLowerCase().includes(locLower));
        }
        
        // Date-wise price logic simulation
        if (checkinDate) {
            const dateObj = new Date(checkinDate);
            const day = dateObj.getDay(); // 0 is Sunday, 6 is Saturday
            hotels = hotels.map(h => {
                let multiplier = 1.0;
                if (day === 0 || day === 6) multiplier = 1.3; // 30% extra on weekends
                return { ...h, price_per_night: (parseFloat(h.price_per_night) * multiplier).toFixed(0), _date: checkinDate };
            });
        }
        
        console.log(`Hotels after filter: ${hotels.length}`);
        renderHotels(hotels); 
        el('load-hotels-btn').textContent = "Find Hotels";
    };
    
    // Global Search
    if(el('global-search-btn')) el('global-search-btn').onclick = () => {
        const q = el('global-search-input').value.toLowerCase().trim();
        if(!q) return alert("Please enter something to search!");
        
        document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
        show('global-section');
        
        const results = { buses: [], flights: [], hotels: [], foods: [], trains: [] };
        
        // Tokenize query (e.g. "delhi to mumbai bus" -> ["delhi", "mumbai", "bus"])
        const ignoreWords = ['to', 'from', 'in', 'the', 'for', 'a'];
        const tokens = q.split(/\s+/).filter(t => !ignoreWords.includes(t));
        
        const matchesTokens = (strArr) => {
            const fullStr = strArr.join(' ').toLowerCase();
            return tokens.every(tk => fullStr.includes(tk));
        };
        
        // Push matches (capped to 20 per category for performance)
        for (const b of ALL_DATA.buses) {
             if (matchesTokens([b.name, b.source, b.destination, b.type, 'bus'])) {
                 if (results.buses.length < 20) results.buses.push({...b, _category:'Bus'});
             }
        }
        for (const f of ALL_DATA.flights) {
             if (matchesTokens([f.airline, f.source, f.destination, 'flight', 'air'])) {
                 if (results.flights.length < 20) results.flights.push({...f, _category:'Flight'});
             }
        }
        for (const h of ALL_DATA.hotels) {
             if (matchesTokens([h.name, h.location, h.rating, 'hotel', 'stay'])) {
                 if (results.hotels.length < 20) results.hotels.push({...h, _category:'Hotel'});
             }
        }
        for (const f of ALL_DATA.foods) {
             if (matchesTokens([f.name, f.restaurant, f.category, f.type, 'food', 'meal'])) {
                 if (results.foods.length < 20) results.foods.push({...f, _category:'Food'});
             }
        }
        for (const t of ALL_DATA.trains) {
            if (matchesTokens([t.name, t.source, t.destination, 'train', 'irctc'])) {
                 if (results.trains.length < 20) results.trains.push({...t, _category:'Train'});
            }
        }

        renderGlobal(results, q);
    };

    // Food
    if(el('load-foods-btn')) el('load-foods-btn').onclick = async () => {
        const q = el('food-search-input').value.toLowerCase().trim();
        let foods = ALL_DATA.foods.length ? ALL_DATA.foods : await fetchData('/foods');
        if(q) foods = foods.filter(f => f.name.toLowerCase().includes(q) || f.restaurant.toLowerCase().includes(q));
        renderFoods(foods);
    };
}

function setupSupportInteractions() {
    if(el('support-btn')) {
        el('support-btn').onclick = () => {
            const panel = el('support-panel');
            if(panel.classList.contains('hidden')) show('support-panel');
            else hide('support-panel');
        };
    }
    
    if(el('support-type')) {
        el('support-type').onchange = (e) => {
            if(e.target.value === 'stuck_payment') {
                el('support-amount').style.display = 'block';
            } else {
                el('support-amount').style.display = 'none';
            }
        };
    }
    
    if(el('submit-support-btn')) {
        el('submit-support-btn').onclick = async () => {
            const userStr = localStorage.getItem('user');
            if(!userStr) return alert("Please login to submit a request.");
            const user = JSON.parse(userStr);
            
            const type = el('support-type').value;
            const amount = el('support-amount').value || 0;
            
            el('submit-support-btn').textContent = "Submitting...";
            const res = await postData('/support/report', {
                username: user.username,
                issue_type: type,
                details: type === 'stuck_payment' ? { amount: amount } : "User reported missing booking."
            });
            
            el('submit-support-btn').textContent = "Submit Request";
            const msgEl = el('support-msg');
            msgEl.textContent = res.auto_resolution || "We have received your request.";
            msgEl.style.display = 'block';
            
            setTimeout(() => {
                hide('support-panel');
                msgEl.style.display = 'none';
                if(type === 'missing_booking') loadHistory(); // refresh history
            }, 6000);
        };
    }
}

function setupSearchInteractions() {
    // --- PNR Checker ---
    if(el('check-pnr-btn')) {
        el('check-pnr-btn').onclick = async () => {
             const pnr = el('pnr-input').value.trim();
             if(pnr.length !== 10) return alert("Please enter a valid 10-digit PNR");
             el('check-pnr-btn').textContent = "...";
             try {
                 const res = await fetchData(`/pnr/${pnr}`);
                 const prob = res.confirmation_probability || 0;
                 let color = prob > 80 ? '#27ae60' : (prob > 40 ? '#f39c12' : '#e74c3c');
                 el('pnr-result').innerHTML = `
                    <div style="background:#f1f2f6; padding:15px; border-radius:8px; border-left:4px solid ${color}">
                        <strong style="display:block;">PNR: ${res.pnr}</strong>
                        <span style="color:${color}; font-weight:bold;">${res.status}</span>
                        <div style="margin-top:10px; background:#ddd; height:8px; border-radius:4px; overflow:hidden;">
                            <div style="width:${prob}%; height:100%; background:${color};"></div>
                        </div>
                        <small style="color:#7f8c8d; display:block; margin-top:5px;">${res.message}</small>
                    </div>
                 `;
                 show('pnr-result');
             } catch(e) {
                 alert("Error checking PNR");
             }
             el('check-pnr-btn').textContent = "Check";
        };
    }

    // --- Bus Search ---
    el('search-bus-btn').onclick = async () => {
        const src = el('source-select').value;
        const dst = el('dest-select').value;
        const travelDate = el('bus-date') ? el('bus-date').value : null;
        selectedDestination = dst;
        el('search-bus-btn').textContent = "Searching...";
        
        let qs = `?source=${encodeURIComponent(src)}&destination=${encodeURIComponent(dst)}`;
        if (travelDate) qs += `&date=${encodeURIComponent(travelDate)}`;
        let buses = await fetchData(`/buses${qs}`);
        
        if(buses.length === 0) { 
             buses = (await fetchData(`/buses?source=${encodeURIComponent(src)}&destination=All`)).slice(0, 5); 
             if (buses.length === 0) buses = (await fetchData('/buses')).slice(0,5);
             alert("No direct buses found for this specific route on this date. Showing popular buses instead."); 
        }
        
        currentBuses = buses; renderBuses(buses); el('search-bus-btn').textContent = "Find my Bus";
        if (buses.length > 0) { renderRecommendation(buses, 'Bus'); } else { hide('bus-recommendation'); }
    };
    
    // --- Train Search ---
    if(el('search-train-btn')) {
        el('search-train-btn').onclick = async () => {
            const src = el('train-src-select').value;
            const dst = el('train-dest-select').value;
            const travelDate = el('train-date') ? el('train-date').value : null;
            selectedDestination = dst;
            el('search-train-btn').textContent = "Searching...";
            
            let qs = `?source=${encodeURIComponent(src)}&destination=${encodeURIComponent(dst)}`;
            if (travelDate) qs += `&date=${encodeURIComponent(travelDate)}`;
            let trains = await fetchData(`/trains${qs}`);
            
            if(trains.length === 0) { 
                 trains = (await fetchData(`/trains?source=${encodeURIComponent(src)}&destination=All`)).slice(0, 5);
                 if (trains.length === 0) trains = (await fetchData('/trains')).slice(0,5);
                 alert("No direct trains found. Showing popular trains."); 
            }
            
            currentTrains = trains; renderTrains(trains); 
            el('search-train-btn').textContent = "Search Trains";
            if (trains.length > 0) { renderRecommendation(trains, 'Train'); } else { hide('train-recommendation'); }
        };
    }
}

// --- CELEBRATION HELPERS ---
function triggerConfetti() {
    var end = Date.now() + (2 * 1000);
    var colors = ['#0984e3', '#e17055', '#e67e22', '#2ecc71'];
    (function frame() {
        confetti({ particleCount: 5, angle: 60, spread: 55, origin: { x: 0 }, colors: colors });
        confetti({ particleCount: 5, angle: 120, spread: 55, origin: { x: 1 }, colors: colors });
        if (Date.now() < end) { requestAnimationFrame(frame); }
    }());
}

function showSuccessPopup(title, text, isFlight = false) {
    triggerConfetti();
    Swal.fire({
        title: '🎉 ' + title + ' 🎉',
        html: text + '<br><br><b>Enjoy your booking with Travel Buddy! 🎈</b>',
        icon: 'success',
        confirmButtonText: isFlight ? 'Find Hotels' : 'View in History',
        confirmButtonColor: '#e17055',
        backdrop: `rgba(0,0,0,0.6)`
    }).then((result) => {
        if (isFlight) {
            document.querySelector('[data-tab=hotel]').click();
        } else {
            document.querySelector('[data-tab=history]').click();
        }
    });
}

// --- BOOKING LOGIC ---

async function bookBus(id, name, price) {
    const user = JSON.parse(localStorage.getItem('user'));
    const isFreeCancel = el('free-cancel-check') ? el('free-cancel-check').checked : false;
    const res = await postData('/book/bus', { user_name: user.username, bus_id: id, price: _currentAmount, details: name, free_cancellation: isFreeCancel, seat_id: currentSeatId });
    if (res.message) showSuccessPopup('Congratulations!', `Your bus seat <b>${currentSeatId}</b> has been successfully booked.`);
    else Swal.fire('Error', 'Booking failed', 'error');
}

async function bookTrain(id, name, price) {
    const user = JSON.parse(localStorage.getItem('user'));
    const isFreeCancel = el('free-cancel-check') ? el('free-cancel-check').checked : false;
    const res = await postData('/book/train', { user_name: user.username, train_id: id, price: _currentAmount, details: name, free_cancellation: isFreeCancel });
    if (res.message) showSuccessPopup('Congratulations!', `Your train ticket is booked.<br><b>PNR: ${res.pnr}</b>`);
    else Swal.fire('Error', 'Booking failed', 'error');
}

async function bookFlight(id, name, price) {
    const user = JSON.parse(localStorage.getItem('user'));
    const isFreeCancel = el('free-cancel-check') ? el('free-cancel-check').checked : false;
    const res = await postData('/book/flight', { flight_id: id, user_name: user.username, price: _currentAmount, details: name, free_cancellation: isFreeCancel });
    if (res.message) {
        selectedDestination = name.split(' to ')[1].split(' ')[0];
        showSuccessPopup('Congratulations!', `Flight booked successfully!`, true);
    } else Swal.fire('Error', 'Booking failed', 'error');
}

async function bookHotel(id, name, price) {
    const user = JSON.parse(localStorage.getItem('user'));
    const res = await postData('/book/hotel', { hotel_id: id, user_name: user.username, price: _currentAmount, details: name });
    if (res.message) showSuccessPopup('Congratulations!', 'Your hotel stay has been reserved successfully.');
    else Swal.fire('Error', 'Hotel reservation failed', 'error');
}

async function bookFood(id, name, price) {
    const user = JSON.parse(localStorage.getItem('user'));
    const res = await postData('/book/food', { food_id: id, user_name: user.username, price: _currentAmount, details: name });
    if (res.message) showSuccessPopup('Congratulations!', 'Your food order is confirmed! Enjoy your meal.');
    else Swal.fire('Error', 'Food order failed', 'error');
}

// --- RENDERING ---

async function loadHistory() {
    const user = JSON.parse(localStorage.getItem('user'));
    const list = el('history-list'); list.innerHTML = 'Loading...';
    if(!user) return;
    
    const history = await fetchData(`/history/${user.username}`);
    list.innerHTML = '';
    if(!history || history.length === 0) { list.innerHTML = '<p>No bookings found.</p>'; return; }
    
    // Sort by date desc (mock date in CSV is string, so raw sort)
    history.reverse().forEach(h => {
        const icon = h.type === 'flight' ? 'fa-plane' : (h.type === 'hotel' ? 'fa-hotel' : (h.type === 'bus' ? 'fa-bus' : (h.type === 'train' ? 'fa-train' : 'fa-hamburger')));
        const color = h.type === 'flight' ? '#0984e3' : (h.type === 'hotel' ? '#e17055' : (h.type === 'bus' ? '#e67e22' : (h.type === 'train' ? '#2c3e50' : '#27ae60')));
        const typeCapitalized = h.type.charAt(0).toUpperCase() + h.type.slice(1);
        
        const div = document.createElement('div'); 
        div.className = 'card history-card';
        div.style.transition = 'transform 0.2s ease, box-shadow 0.2s ease';
        div.onmouseover = () => { div.style.transform = 'translateY(-3px)'; div.style.boxShadow = '0 10px 20px rgba(0,0,0,0.1)'; };
        div.onmouseout = () => { div.style.transform = 'translateY(0)'; div.style.boxShadow = 'var(--shadow)'; };

        div.innerHTML = `
            <div style="display:flex; align-items:center; gap:15px;">
                <div style="background:${color}; width:50px; height:50px; border-radius:50%; display:flex; justify-content:center; align-items:center; color:white; font-size:1.5rem; box-shadow: 0 4px 10px ${color}66;">
                    <i class="fas ${icon}"></i>
                </div>
                <div>
                    <h3 style="margin:0; text-transform:capitalize; font-weight:600;">${typeCapitalized} Booking</h3>
                    <p style="margin:5px 0; color:#636e72; font-size:0.95rem;">${h.details || 'Details unavailable'}</p>
                    <small style="color:#aaa; display:flex; align-items:center; gap:5px;"><i class="far fa-clock"></i> ${h.date}</small>
                </div>
            </div>
            <div style="text-align:right">
                <h3 style="color:${color}; margin:0 0 12px 0; font-size:1.3rem;">₹${h.price}</h3>
                <button class="primary-btn small-btn cancel-booking-btn" 
                    style="background:linear-gradient(135deg, #ff7675, #d63031); border:none; padding:8px 16px; border-radius: 20px; font-weight: 600; font-size:0.85rem; box-shadow: 0 4px 8px rgba(214, 48, 49, 0.3); transition: all 0.3s ease; display:flex; align-items:center; gap:6px; cursor: pointer; color:white;" 
                    onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 6px 12px rgba(214, 48, 49, 0.4)'" 
                    onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 4px 8px rgba(214, 48, 49, 0.3)'"
                    data-id="${h.booking_id}" data-price="${h.price}" data-type="${typeCapitalized}">
                    <i class="fas fa-times-circle"></i> Cancel ${typeCapitalized}
                </button>
            </div>
        `;
        list.appendChild(div);
    });
    
    document.querySelectorAll('.cancel-booking-btn').forEach(btn => {
        btn.onclick = (e) => {
            const currentBtn = e.currentTarget;
            cancelBooking(currentBtn.dataset.id, currentBtn.dataset.price, currentBtn.dataset.type, currentBtn);
        };
    });
}

async function cancelBooking(bookingId, price, type, btnElement) {
    if (!confirm(`Are you sure you want to cancel this ${type}? ₹${price} will be refunded directly to your wallet.`)) {
        return;
    }
    
    const originalText = btnElement.innerHTML;
    btnElement.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Cancelling...';
    btnElement.style.pointerEvents = 'none';
    
    try {
        const res = await fetch(`${API_BASE_URL}/book/cancel/${bookingId}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' }
        });
        const data = await res.json();
        if (res.ok) {
            btnElement.innerHTML = '<i class="fas fa-check-circle"></i> Cancelled';
            btnElement.style.background = 'linear-gradient(135deg, #2ecc71, #27ae60)';
            btnElement.style.boxShadow = '0 4px 8px rgba(39, 174, 96, 0.3)';
            setTimeout(() => {
                Swal.fire({
                    title: `${type} Cancelled`,
                    html: `Your ${type.toLowerCase()} has been cancelled and refunded successfully.<br><br><b style="color:#e17055;">Enjoy your journey with Travel Buddy! 🎈</b>`,
                    icon: 'success',
                    confirmButtonText: 'Okay',
                    confirmButtonColor: '#27ae60',
                    backdrop: `rgba(0,0,0,0.6)`
                }).then(() => {
                    loadHistory();
                });
            }, 600);
        } else {
            alert(data.error || `Failed to cancel ${type}.`);
            btnElement.innerHTML = originalText;
            btnElement.style.pointerEvents = 'auto';
        }
    } catch(e) {
        alert(`Error cancelling ${type}.`);
        btnElement.innerHTML = originalText;
        btnElement.style.pointerEvents = 'auto';
    }
}

// ================= RENDER FUNCTIONS =================

function renderTrains(trains) {
    const list = el('train-list');
    list.innerHTML = '';
    
    if(!trains || trains.length === 0) {
        list.innerHTML = '<p style="text-align:center; padding:20px;">No trains found for this route.</p>';
        return;
    }
    
    trains.slice(0, 30).forEach(train => {
        const div = document.createElement('div'); div.className = 'card';
        const isWl = train.status.toLowerCase().includes('waitlist');
        const statusColor = isWl ? '#e67e22' : '#27ae60';
        
        div.innerHTML = `
            <div class="bus-info">
                <h3>${train.name} <span style="font-size:0.8rem; background:#ecf0f1; padding:2px 8px; border-radius:12px;">IRCTC</span></h3>
                <p><strong>${train.source}</strong> ➝ <strong>${train.destination}</strong></p>
                <p style="color:#636e72"><i class="far fa-clock"></i> ${train.departure_time} • <i class="fas fa-hourglass-half"></i> ${train.duration}</p>
                <div style="background:#f1f2f6; display:inline-block; padding:5px 10px; border-radius:5px; margin-top:5px; border-left:3px solid ${statusColor}">
                    <strong style="color:${statusColor}">${train.status}</strong>
                    ${isWl ? `<br><small style="color:#c0392b"><i class="fas fa-exclamation-circle"></i> High chance of remaining WL</small>` : ''}
                </div>
            </div>
            <div class="bus-action" style="text-align:right">
                <div>
                   ${train._date ? `<small style="color:#d35400; display:block;">Departs ${train._date}</small>` : ''}
                   <h3 style="color:#0984e3; margin:0">₹${train.price}</h3>
                </div>
                <button class="primary-btn select-btn" style="margin-top:10px" data-id="${train.id}" data-name="${train.name} ${train._date ? '('+train._date+')' : ''}" data-price="${train.price}" data-type="train" ${isWl ? 'data-waitlist="true"' : ''}>Book Now</button>
            </div>
        `;
        list.appendChild(div);
    });
    
    document.querySelectorAll('.select-btn[data-type="train"]').forEach(btn => {
        btn.onclick = (e) => {
            const isWl = e.target.getAttribute('data-waitlist') === 'true';
            if (isWl) {
                const wantAlt = confirm(`This train is waitlisted. Would you like to view alternative buses to ${selectedDestination} instead?`);
                if(wantAlt) {
                    document.querySelector('[data-tab="bus"]').click(); // switch to bus
                    el('dest-select').value = selectedDestination;
                    el('search-bus-btn').click();
                    return;
                }
            }
            bookingWrapper(() => bookTrain(e.target.dataset.id, e.target.dataset.name, e.target.dataset.price), e.target.dataset.price, 'Train Ticket');
        };
    });
}

function renderBuses(buses) {
    const list = el('bus-list'); list.innerHTML = ''; show('bus-list'); hide('bus-booking-container');
    if(buses.length === 0) { list.innerHTML='<p>No buses available.</p>'; return; }

    buses.slice(0, 30).forEach(bus => {
        // Safe access to safe defaults
        const amenities = bus.amenities ? bus.amenities.split(',').map(a => `<span class="amenity-tag"><i class="fas fa-check"></i> ${a.trim()}</span>`).join('') : '';
        const rating = bus.rating || '4.0';
        
        const div = document.createElement('div'); div.className = 'card';
        div.innerHTML = `
            <div class="bus-info">
                <h3>${bus.name} <span class="bus-type-badge">${bus.type}</span> <span class="rating-badge">★ ${rating}</span></h3>
                <p><strong>${bus.source}</strong> ➝ <strong>${bus.destination}</strong></p>
                <div style="margin:10px 0;">${amenities}</div>
                <p style="color:#636e72"><i class="far fa-clock"></i> ${bus.departure_time} • <i class="fas fa-hourglass-half"></i> ${bus.duration || '8h'}</p>
                <p style="font-size:0.8rem; color:#636e72">Boarding: ${bus.boarding_points || 'Main Stand'}</p>
                <p style="color:#e74c3c; font-size:0.8rem">⚠️ ${bus.seats_left || '5'} seats left!</p>
            </div>
            <div class="bus-action" style="text-align:right">
                <div>
                   ${bus._date ? `<small style="color:#d35400; display:block;">On ${bus._date}</small>` : ''}
                   <h3 style="color:#0984e3; margin:0">₹${bus.price}</h3>
                </div>
                <button class="primary-btn select-btn" style="margin-top:10px" data-id="${bus.id}" data-name="${bus.name} ${bus._date ? '('+bus._date+')' : ''}" data-price="${bus.price}" data-type="bus">Select</button>
            </div>
        `;
        list.appendChild(div);
    });
    document.querySelectorAll('.select-btn[data-type="bus"]').forEach(b => b.onclick = (e) => selectBus(e.target.dataset.id, e.target.dataset.name, e.target.dataset.price));
}

function selectBus(id, name, price) {
    el('selected-bus-name').textContent = name; hide('bus-list'); show('bus-booking-container');
    el('book-bus-btn').dataset.price = price;
    el('book-bus-btn').onclick = () => bookingWrapper(() => bookBus(id, name, price), price, name);
    setTimeout(() => { if(!busScene) { busScene = new BusScene('canvas-container', handleSeatClick); busScene.createSeats(9,4); } busScene.resize(); busScene.updateSeatStatus(['1A','3C']); }, 100);
}
function handleSeatClick(sid) { currentSeatId = sid; el('seat-label').textContent = sid || '-'; el('book-bus-btn').disabled = !sid; }

function sortFlights(criteria) {
    if(!currentFlights.length) return;
    
    if(criteria === 'price') {
        currentFlights.sort((a,b) => parseFloat(a.price) - parseFloat(b.price));
    } else if (criteria === 'duration') {
        currentFlights.sort((a,b) => {
            const getMinutes = (str) => {
                // Parse "2h 15m" or "45m"
                let h = 0, m = 0;
                const hMatch = str.match(/(\d+)h/);
                const mMatch = str.match(/(\d+)m/);
                if(hMatch) h = parseInt(hMatch[1]);
                if(mMatch) m = parseInt(mMatch[1]);
                return h * 60 + m;
            };
            return getMinutes(a.duration) - getMinutes(b.duration);
        });
    }
    renderFlights(currentFlights);
    // Update visual state of buttons
    document.querySelectorAll('.sort-options button').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
}

function sortTours(criteria, type) {
    let targetArr = type === 'bus' ? currentBuses : currentTrains;
    if(!targetArr || !targetArr.length) return;
    
    if(criteria === 'price') {
        targetArr.sort((a,b) => parseFloat(a.price) - parseFloat(b.price));
    } else if (criteria === 'duration') {
        const getMinutes = (str) => {
            let h = 0, m = 0;
            const hMatch = str.match(/(\d+)h/);
            const mMatch = str.match(/(\d+)m/);
            if(hMatch) h = parseInt(hMatch[1]);
            if(mMatch) m = parseInt(mMatch[1]);
            return h * 60 + m;
        };
        targetArr.sort((a,b) => getMinutes(a.duration) - getMinutes(b.duration));
    }
    
    if (type === 'bus') { renderBuses(targetArr); el('bus-list').style.display='grid'; }
    else if (type === 'train') renderTrains(targetArr);
    
    document.querySelectorAll(`.sort-options-${type} button`).forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
}

function renderFlights(flights) {
    const list = el('flight-list'); list.innerHTML = '';
    if(!flights || flights.length === 0) { list.innerHTML = '<p style="text-align:center; padding:20px;">No flights found for this route. Try "Anywhere" as destination.</p>'; return; }
    
    // Find min price for badge
    const minPrice = Math.min(...flights.map(f=>parseFloat(f.price)));

    flights.slice(0, 30).forEach(f => {
        const isCheapest = parseFloat(f.price) === minPrice;
        const div = document.createElement('div'); div.className = 'card';
        div.innerHTML = `
            <div>
                <h3><i class="fas fa-plane"></i> ${f.airline} <small>(${f.id})</small>
                ${isCheapest ? '<span style="background:#27ae60; color:white; font-size:12px; padding:2px 6px; border-radius:4px; margin-left:10px">Best Price</span>' : ''}</h3>
                <div class="flight-meta">
                    <span><i class="fas fa-clock"></i> ${f.time}</span>
                    <span><i class="fas fa-hourglass-start"></i> ${f.duration}</span>
                    <span><i class="fas fa-map-marker-alt"></i> ${f.stops || 'Non-stop'}</span>
                </div>
                <div style="font-size:0.85rem; margin-top:5px;">
                    <span class="policy-badge">${f.cancellation_policy || 'Standard'}</span>
                    <span class="policy-badge" style="background:#e3f2fd; color:#0984e3"><i class="fas fa-suitcase"></i> ${f.baggage || '15kg'}</span>
                </div>
                <p style="color:#636e72; font-size:0.8rem; margin-top:5px;">Terminal: ${f.terminal || 'T1'}</p>
            </div>
            <div style="text-align:right; display:flex; flex-direction:column; justify-content:space-between; align-items:flex-end">
                <div>
                   ${f._date ? `<small style="color:#d35400; display:block;">On ${f._date}</small>` : ''}
                   <h3 style="color:#0984e3; margin:0">₹${f.price}</h3>
                </div>
                <button class="primary-btn book-flight-btn" data-price="${f.price}" data-dest="${f.destination}" data-id="${f.id}" data-name="${f.source} to ${f.destination} ${f._date ? 'on '+f._date : ''}" data-type="flight">Book</button>
            </div>
        `;
        list.appendChild(div);
    });
    
    document.querySelectorAll('.book-flight-btn').forEach(btn => {
        btn.onclick = (e) => {
            const t = e.target.dataset.type;
            const nm = e.target.dataset.name;
            const pr = e.target.dataset.price;
            const id = e.target.dataset.id;
            
            if(t==='bus') bookingWrapper(() => bookBus(id, nm, pr), pr, nm);
            if(t==='train') bookingWrapper(() => bookTrain(id, nm, pr), pr, nm);
            if(t==='flight') bookingWrapper(() => bookFlight(id, nm, pr), pr, nm);
            if(t==='hotel') bookingWrapper(() => bookHotel(id, nm, pr), pr, nm);
            if(t==='food') bookingWrapper(() => bookFood(id, nm, pr), pr, nm);
        };
    });
}

function renderRecommendation(items, type) {
    const listId = type === 'Flight' ? 'flight-recommendation' : (type === 'Bus' ? 'bus-recommendation' : 'train-recommendation');
    const contentId = type === 'Flight' ? 'rec-flight-content' : (type === 'Bus' ? 'rec-bus-content' : 'rec-train-content');
    const recDiv = el(listId); 
    if(!items || items.length === 0 || !recDiv) { if(recDiv) hide(listId); return; }
    
    // Best Value logic: simple weighted score based on price and duration. lower is better.
    const getMins = (str) => {
        let h = 0, m = 0;
        const hMatch = str.match(/(\d+)h/);
        const mMatch = str.match(/(\d+)m/);
        if(hMatch) h = parseInt(hMatch[1]);
        if(mMatch) m = parseInt(mMatch[1]);
        return h * 60 + m;
    };
    
    let best = items[0];
    let bestScore = Infinity;
    
    items.forEach(item => {
        const pr = parseFloat(item.price);
        const dur = getMins(item.duration);
        // We value 1 hour around 500 Rs for comparison
        const score = pr + (dur / 60) * 500;
        if(score < bestScore) {
            bestScore = score;
            best = item;
        }
    });

    show(listId);
    
    let title = '', subtitle = '', policy = '';
    let btnClass = '';
    if(type === 'Flight') {
        title = best.airline; subtitle = `${best.source} ➝ ${best.destination}`; policy = best.cancellation_policy;
        btnClass = `book-flight-btn`;
    } else if(type === 'Bus') {
        title = best.name; subtitle = `${best.source} ➝ ${best.destination}`; policy = best.amenities ? 'Amenities Included' : 'Standard';
        btnClass = `select-btn`;
    } else if (type === 'Train') {
        title = best.name; subtitle = `${best.source} ➝ ${best.destination}`; policy = best.status;
        btnClass = `select-btn`;
    }
    
    el(contentId).innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
            <div>
                <h3 style="margin:0; color:#d35400"><i class="fas fa-tags"></i> Premium Pick: ${title}</h3>
                <p style="margin:5px 0; font-size:0.9rem">${subtitle}</p>
                <div style="display:flex; gap:10px; font-size:0.8rem; color:#27ae60">
                    <span><i class="fas fa-check-circle"></i> ${policy}</span>
                    <span><i class="fas fa-clock"></i> ${best.duration}</span>
                </div>
            </div>
            <div style="text-align:right">
                <h2 style="color:#27ae60; margin:0">₹${best.price}</h2>
                <button class="primary-btn small-btn ${btnClass}" data-id="${best.id}" data-name="${best.name || best.airline} ${best._date ? '('+best._date+')':''}" data-price="${best.price}" data-type="${type.toLowerCase()}">Best Value</button>
            </div>
        </div>
    `;
    
    // Attach event dynamically to the injected button
    const btnNode = el(contentId).querySelector('button');
    btnNode.onclick = (e) => {
        const pr = e.target.dataset.price;
        const nm = e.target.dataset.name;
        const id = e.target.dataset.id;
        if(type === 'Bus') selectBus(id, nm, pr);
        if(type === 'Train') bookingWrapper(() => bookTrain(id, nm, pr), pr, nm);
        if(type === 'Flight') bookingWrapper(() => bookFlight(id, nm, pr), pr, nm);
    };
}

function renderHotels(hotels) {
    const list = el('hotel-list'); list.innerHTML = '';
    console.log("Rendering hotels:", hotels.length);
    
    if(!hotels || hotels.length === 0) { 
        list.innerHTML = '<div style="grid-column:1/-1; text-align:center; padding:20px; color:#636e72"><h3>No hotels found in this location.</h3><p>Try searching for "All Locations" or popular cities like Goa, Mumbai.</p></div>'; 
        return; 
    }

    hotels.slice(0, 30).forEach(h => {
        const discount = Math.floor(Math.random() * 20) + 5; 
        
        // Safety check for amenities
        let amenityHTML = '';
        if(h.amenities && typeof h.amenities === 'string') {
            amenityHTML = h.amenities.split(',').slice(0,3).map(a => `<span class="amenity-tag">${a.trim()}</span>`).join('');
        }
        
        const div = document.createElement('div'); div.className = 'card hotel-card'; // Added hotel-card class
        div.innerHTML = `
            <div style="position:relative">
               <img src="${h.image_url}" class="card-img" style="height:180px; width:100%; object-fit:cover; border-radius:8px 8px 0 0;" alt="${h.name}" onerror="this.src='https://via.placeholder.com/300x180?text=Hotel'">
               <span class="rating-badge" style="position:absolute; top:10px; right:10px;">★ ${h.rating}</span>
            </div>
            <div style="padding:15px">
                <h3 style="margin:5px 0">${h.name}</h3>
                <p style="color:#636e72; font-size:0.9rem"><i class="fas fa-map-marker-alt"></i> ${h.location}</p>
                
                <div style="margin:10px 0;">${amenityHTML}</div>
                
                <p style="font-size:0.8rem; color:#27ae60; background:#e8f5e9; padding:4px; border-radius:4px; display:inline-block">
                    <i class="fas fa-check"></i> ${h.cancellation_policy || 'Free Cancellation'}
                </p>

                <div style="display:flex; justify-content:space-between; align-items:end; margin-top:15px; border-top:1px solid #eee; padding-top:10px">
                    <div>
                        ${h._date ? `<small style="color:#d35400; display:block;">From ${h._date}</small>` : ''}
                        <span style="display:block; text-decoration:line-through; font-size:0.8rem; color:#aaa">₹${Math.floor(h.price_per_night*1.2)}</span>
                        <h3 style="margin:0; color:#e17055">₹${h.price_per_night}</h3>
                        <small style="color:#aaa">per night</small>
                    </div>
                    <button class="primary-btn book-hotel-btn" data-price="${h.price_per_night}" data-id="${h.id}" data-name="${h.name} ${h._date ? 'from '+h._date : ''}" data-type="hotel">Reserve</button>
                </div>
            </div>
        `;
        list.appendChild(div);
    });
    document.querySelectorAll('.book-hotel-btn').forEach(btn => btn.onclick = (e) => bookingWrapper(() => bookHotel(e.target.dataset.id, e.target.dataset.name, e.target.dataset.price), e.target.dataset.price, e.target.dataset.name));
}


function renderFoods(foods) {
    const list = el('food-list'); list.innerHTML = '';
    if(!foods || foods.length === 0) { list.innerHTML = '<p>No food items found.</p>'; return; }

    foods.slice(0, 30).forEach(f => {
        const div = document.createElement('div'); div.className = 'card';
        const typeIcon = f.type.toLowerCase() === 'veg' ? '<span style="color:green">●</span> Veg' : '<span style="color:red">●</span> Non-Veg';
        div.innerHTML = `
            <img src="${f.image_url}" style="width:100%; height:150px; object-fit:cover; border-radius:8px 8px 0 0;" onerror="this.src='https://via.placeholder.com/300x150?text=Food'">
            <div style="padding:15px;">
                <h3 style="margin:5px 0">${f.name}</h3>
                <p style="color:#636e72; font-size:0.9rem"><i class="fas fa-store"></i> ${f.restaurant}</p>
                <p style="font-size:0.8rem;">${typeIcon} | ★ ${f.rating} | ${f.category}</p>
                <div style="display:flex; justify-content:space-between; align-items:end; margin-top:10px">
                    <h3 style="color:#e17055; margin:0">₹${f.price}</h3>
                    <button class="primary-btn small-btn book-food-btn" data-price="${f.price}" data-id="${f.id}" data-name="${f.name} from ${f.restaurant}" data-type="food">Order</button>
                </div>
            </div>
        `;
        list.appendChild(div);
    });
    document.querySelectorAll('.book-food-btn').forEach(btn => btn.onclick = (e) => bookingWrapper(() => bookFood(e.target.dataset.id, e.target.dataset.name, e.target.dataset.price), e.target.dataset.price, e.target.dataset.name));
}

function renderGlobal(data, keyword) {
    const list = el('global-search-list'); list.innerHTML = '';
    
    let totalResults = 0;
    for (const key in data) {
        totalResults += data[key].length;
    }

    if(totalResults === 0) { list.innerHTML = '<p>No results found across categories.</p>'; return; }
    
    // Helper to render mixed card
    const makeCard = (item, type, title, subtitle, price, idLabel) => {
        const div = document.createElement('div'); div.className = 'card slide-in';
        let icon = type==='bus'?'fa-bus':(type==='flight'?'fa-plane':(type==='hotel'?'fa-hotel':(type==='train'?'fa-train':'fa-hamburger')));
        div.innerHTML = `
            <div style="flex:1">
                <span style="font-size:0.7rem; text-transform:uppercase; font-weight:bold; color:var(--primary-color); letter-spacing:1px"><i class="fas ${icon}"></i> ${type}</span>
                <h3 style="margin:5px 0">${title}</h3>
                <p style="margin:0; color:#636e72">${subtitle}</p>
            </div>
            <div style="text-align:right">
                <h3 style="color:var(--primary-dark); margin:0 0 10px 0;">₹${price}</h3>
                <button class="primary-btn book-global-btn" data-type="${type}" data-id="${item.id}" data-price="${price}" data-name="${title}">Book</button>
            </div>
        `;
        list.appendChild(div);
    };

    if(data.buses) data.buses.forEach(b => makeCard(b, 'bus', b.name, `${b.source} to ${b.destination}`, b.price, 'id'));
    if(data.trains) data.trains.forEach(t => makeCard(t, 'train', t.name, `${t.source} to ${t.destination} • ${t.status}`, t.price, 'id'));
    if(data.flights) data.flights.forEach(f => makeCard(f, 'flight', f.airline, `${f.source} to ${f.destination}`, f.price, 'flight_id'));
    if(data.hotels) data.hotels.forEach(h => makeCard(h, 'hotel', h.name, `${h.location} • ${h.rating}⭐`, h.price_per_night, 'id'));
    if(data.foods) data.foods.forEach(f => makeCard(f, 'food', f.name, `${f.restaurant} • ${f.type}`, f.price, 'id'));

    document.querySelectorAll('.book-global-btn').forEach(btn => {
        btn.onclick = (e) => {
            const type = e.target.dataset.type;
            const name = e.target.dataset.name;
            const price = e.target.dataset.price;
            const id = e.target.dataset.id;

            if(type === 'bus') bookingWrapper(() => bookBus(id, name, price), price, name);
            else if(type === 'train') bookingWrapper(() => bookTrain(id, name, price), price, name);
            else if(type === 'flight') bookingWrapper(() => bookFlight(id, name, price), price, name);
            else if(type === 'hotel') bookingWrapper(() => bookHotel(id, name, price), price, name);
            else if(type === 'food') bookingWrapper(() => bookFood(id, name, price), price, name);
        };
    });
}
