class RamadanCompanion {
    constructor() {
        this.initializeApp();
        this.loadData();
        this.setupEventListeners();
        this.updateDisplay();
        this.setupInstallPrompt();
    }

    initializeApp() {
        // Get current Ramadan day (1-30)
        // For demo: Use localStorage, or simulate if not set
        const today = new Date();
        const storedStartDate = localStorage.getItem('ramadanStartDate');
        
        if (!storedStartDate) {
            // Set a mock Ramadan start date for demo
            const mockStart = new Date(today.getFullYear(), 2, 10); // March 10
            localStorage.setItem('ramadanStartDate', mockStart.toISOString());
            this.ramadanStartDate = mockStart;
        } else {
            this.ramadanStartDate = new Date(storedStartDate);
        }
        
        const diffTime = Math.abs(today - this.ramadanStartDate);
        this.ramadanDay = Math.min(Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1, 30);
        
        // Initialize daily data structure
        const todayKey = today.toDateString();
        this.todayData = JSON.parse(localStorage.getItem(todayKey)) || {
            prayers: { fajr: false, zuhr: false, asr: false, maghrib: false, isha: false, taraweeh: false },
            fasting: { sehri: false, iftar: false, complete: false },
            quran: { tilawat: 0, translation: 0, tafseer: 0 },
            dhikr: { tasbih: 0, tahmid: 0, takbir: 0 },
            charity: { zakat: 0, sadaqah: 0 }
        };
    }

    loadData() {
        // Load saved totals
        this.totalData = JSON.parse(localStorage.getItem('ramadanTotals')) || {
            totalRozas: 0,
            consecutiveRozas: 0,
            totalCharity: 0
        };
    }

    setupEventListeners() {
        // Tab navigation
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => this.switchTab(btn.dataset.tab));
        });

        // Prayer checkboxes
        document.querySelectorAll('.prayer-checkbox').forEach(cb => {
            cb.addEventListener('change', (e) => this.togglePrayer(e.target));
        });

        // Fasting checkboxes
        document.querySelectorAll('.fasting-checkbox').forEach(cb => {
            cb.addEventListener('change', (e) => this.toggleFasting(e.target));
        });

        // Time buttons
        document.getElementById('setSehriTime').addEventListener('click', () => this.setTime('sehri'));
        document.getElementById('setIftarTime').addEventListener('click', () => this.setTime('iftar'));

        // Quran counters
        document.querySelectorAll('.counter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.adjustQuran(e.target));
        });

        // Dhikr counters
        document.querySelectorAll('.dhikr-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.adjustDhikr(e.target));
        });

        // Dhikr reset buttons
        document.querySelectorAll('.reset-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.resetDhikr(e.target.dataset.dhikr));
        });

        // Charity save buttons
        document.querySelectorAll('.save-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.saveCharity(e.target.dataset.charity));
        });

        // Install prompt
        document.getElementById('installBtn').addEventListener('click', () => this.installApp());
        document.getElementById('closeInstall').addEventListener('click', () => {
            document.getElementById('installPrompt').classList.remove('show');
        });
    }

    switchTab(tabName) {
        // Update active tab button
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.tab === tabName) btn.classList.add('active');
        });

        // Show active tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
            if (content.id === tabName) content.classList.add('active');
        });
    }

    togglePrayer(checkbox) {
        const prayerName = checkbox.id;
        this.todayData.prayers[prayerName] = checkbox.checked;
        this.saveTodayData();
        this.updatePrayerProgress();
    }

    toggleFasting(checkbox) {
        const fastingType = checkbox.id;
        
        if (fastingType === 'rozaComplete') {
            if (checkbox.checked) {
                this.todayData.fasting.complete = true;
                this.totalData.totalRozas++;
                this.totalData.consecutiveRozas++;
                localStorage.setItem('ramadanTotals', JSON.stringify(this.totalData));
            } else {
                this.todayData.fasting.complete = false;
                this.totalData.totalRozas = Math.max(0, this.totalData.totalRozas - 1);
                this.totalData.consecutiveRozas = Math.max(0, this.totalData.consecutiveRozas - 1);
                localStorage.setItem('ramadanTotals', JSON.stringify(this.totalData));
            }
        } else {
            this.todayData.fasting[fastingType] = checkbox.checked;
        }
        
        this.saveTodayData();
        this.updateFastingDisplay();
    }

    setTime(timeType) {
        const now = new Date();
        const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        if (timeType === 'sehri') {
            document.getElementById('sehriTime').textContent = timeString;
        } else {
            document.getElementById('iftarTime').textContent = timeString;
        }
    }

    adjustQuran(button) {
        const isPlus = button.classList.contains('plus');
        const tracker = button.closest('.tracker-item');
        const input = tracker.querySelector('input[type="number"]');
        const trackerType = input.id.replace('Pages', '');
        
        let currentValue = parseInt(input.value) || 0;
        currentValue = isPlus ? currentValue + 1 : Math.max(0, currentValue - 1);
        
        input.value = currentValue;
        this.todayData.quran[trackerType] = currentValue;
        this.saveTodayData();
        this.updateQuranProgress();
    }

    adjustDhikr(button) {
        const isPlus = button.classList.contains('plus');
        const dhikrCard = button.closest('.dhikr-card');
        const dhikrType = dhikrCard.querySelector('h3').textContent.toLowerCase();
        const countDisplay = dhikrCard.querySelector('.count-display');
        
        let currentCount = parseInt(countDisplay.textContent) || 0;
        currentCount = isPlus ? currentCount + 1 : Math.max(0, currentCount - 1);
        
        countDisplay.textContent = currentCount;
        this.todayData.dhikr[dhikrType] = currentCount;
        this.saveTodayData();
        this.updateDhikrTotal();
    }

    resetDhikr(dhikrType) {
        this.todayData.dhikr[dhikrType] = 0;
        document.getElementById(dhikrType + 'Count').textContent = '0';
        this.saveTodayData();
        this.updateDhikrTotal();
    }

    saveCharity(charityType) {
        const input = document.getElementById(charityType + 'Amount');
        const amount = parseFloat(input.value) || 0;
        
        if (amount > 0) {
            this.todayData.charity[charityType] += amount;
            this.totalData.totalCharity += amount;
            
            localStorage.setItem('ramadanTotals', JSON.stringify(this.totalData));
            this.saveTodayData();
            
            input.value = '';
            this.updateCharityDisplay();
        }
    }

    saveTodayData() {
        const todayKey = new Date().toDateString();
        localStorage.setItem(todayKey, JSON.stringify(this.todayData));
    }

    updateDisplay() {
        // Update date
        const now = new Date();
        document.getElementById('currentDate').textContent = now.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });

        // Update Ramadan day and phase
        document.getElementById('ramadanDay').textContent = `Day ${this.ramadanDay}`;
        
        let phase = 'Rehmat';
        let phaseColor = '#1a5e3a';
        if (this.ramadanDay > 10 && this.ramadanDay <= 20) {
            phase = 'Maghfirat';
            phaseColor = '#2d8f5a';
        } else if (this.ramadanDay > 20) {
            phase = 'Nijaat';
            phaseColor = '#d4af37';
        }
        
        document.getElementById('ramadanPhase').textContent = phase;
        document.getElementById('ramadanPhase').style.background = phaseColor;
        
        // Update progress bar
        const progress = (this.ramadanDay / 30) * 100;
        document.getElementById('ramadanProgress').style.width = `${progress}%`;

        // Update prayer checkboxes
        Object.keys(this.todayData.prayers).forEach(prayer => {
            const checkbox = document.getElementById(prayer);
            if (checkbox) {
                checkbox.checked = this.todayData.prayers[prayer];
                const card = checkbox.closest('.prayer-card');
                if (this.todayData.prayers[prayer]) {
                    card.classList.add('checked');
                } else {
                    card.classList.remove('checked');
                }
            }
        });

        // Update fasting checkboxes
        Object.keys(this.todayData.fasting).forEach(fasting => {
            const checkbox = document.getElementById(fasting === 'complete' ? 'rozaComplete' : fasting);
            if (checkbox) {
                checkbox.checked = this.todayData.fasting[fasting];
            }
        });

        // Update Quran inputs
        Object.keys(this.todayData.quran).forEach(quran => {
            const input = document.getElementById(quran + 'Pages');
            if (input) {
                input.value = this.todayData.quran[quran];
            }
        });

        // Update Dhikr displays
        Object.keys(this.todayData.dhikr).forEach(dhikr => {
            const display = document.getElementById(dhikr + 'Count');
            if (display) {
                display.textContent = this.todayData.dhikr[dhikr];
            }
        });

        // Update totals
        this.updatePrayerProgress();
        this.updateFastingDisplay();
        this.updateQuranProgress();
        this.updateDhikrTotal();
        this.updateCharityDisplay();
        this.updateMotivation();
    }

    updatePrayerProgress() {
        const completed = Object.values(this.todayData.prayers).filter(Boolean).length;
        const total = 6;
        const progress = (completed / total) * 100;
        
        document.getElementById('prayerProgress').style.width = `${progress}%`;
        document.getElementById('prayerCount').textContent = `${completed}/${total} prayers completed`;
    }

    updateFastingDisplay() {
        document.getElementById('totalRozas').textContent = this.totalData.totalRozas;
        document.getElementById('consecutiveRozas').textContent = this.totalData.consecutiveRozas;
    }

    updateQuranProgress() {
        const totalPages = Object.values(this.todayData.quran).reduce((a, b) => a + b, 0);
        const goal = 20;
        const progress = Math.min((totalPages / goal) * 100, 100);
        
        document.getElementById('quranProgress').style.width = `${progress}%`;
        document.getElementById('quranSummary').textContent = `Total today: ${totalPages} pages`;
    }

    updateDhikrTotal() {
        const total = Object.values(this.todayData.dhikr).reduce((a, b) => a + b, 0);
        document.getElementById('totalDhikr').textContent = total;
    }

    updateCharityDisplay() {
        const todayZakat = this.todayData.charity.zakat || 0;
        const todaySadaqah = this.todayData.charity.sadaqah || 0;
        
        document.getElementById('zakatTotal').textContent = `Total: $${todayZakat.toFixed(2)}`;
        document.getElementById('sadaqahTotal').textContent = `Total: $${todaySadaqah.toFixed(2)}`;
        document.getElementById('totalCharity').textContent = `$${this.totalData.totalCharity.toFixed(2)}`;
    }

    updateMotivation() {
        const motivations = {
            1: {
                title: "The First Ashra - Mercy",
                text: "The first 10 days of Ramadan are the days of mercy. Seek Allah's mercy and forgiveness.",
                dua: "رَبِّ اغْفِرْ وَارْحَمْ وَأَنْتَ خَيْرُ الرَّاحِمِينَ"
            },
            11: {
                title: "The Second Ashra - Forgiveness",
                text: "The middle 10 days are for forgiveness. Ask Allah to forgive your sins.",
                dua: "أَسْتَغْفِرُ اللهَ رَبِّي مِنْ كُلِّ ذَنْبٍ وَأَتُوبُ إِلَيْهِ"
            },
            21: {
                title: "The Third Ashra - Salvation",
                text: "The last 10 days are for seeking refuge from Hellfire. Increase your worship.",
                dua: "اللَّهُمَّ أَجِرْنِي مِنَ النَّارِ"
            }
        };

        let motivation;
        if (this.ramadanDay <= 10) {
            motivation = motivations[1];
        } else if (this.ramadanDay <= 20) {
            motivation = motivations[11];
        } else {
            motivation = motivations[21];
        }

        document.getElementById('motivationTitle').textContent = motivation.title;
        document.getElementById('motivationText').textContent = motivation.text;
        document.getElementById('arabicDua').textContent = motivation.dua;
    }

    setupInstallPrompt() {
        let deferredPrompt;
        
        window.addEventListener('beforeinstallprompt', (e) => {
            // Prevent the mini-infobar from appearing on mobile
            e.preventDefault();
            // Stash the event so it can be triggered later
            deferredPrompt = e;
            // Show the install prompt
            setTimeout(() => {
                document.getElementById('installPrompt').classList.add('show');
            }, 3000);
        });

        window.addEventListener('appinstalled', () => {
            document.getElementById('installPrompt').classList.remove('show');
            deferredPrompt = null;
        });
    }

    installApp() {
        if (window.deferredPrompt) {
            window.deferredPrompt.prompt();
            window.deferredPrompt.userChoice.then((choiceResult) => {
                if (choiceResult.outcome === 'accepted') {
                    console.log('User accepted the install prompt');
                }
                window.deferredPrompt = null;
                document.getElementById('installPrompt').classList.remove('show');
            });
        }
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new RamadanCompanion();
});