// Application State
let appState = {
    token: localStorage.getItem('token') || null,
    user: null,
    applications: [],
    currentFilter: 'all',
    searchQuery: '',
    selectedApp: null
};

// DOM Elements
const authContainer = document.getElementById('auth-container');
const dashboardContainer = document.getElementById('dashboard-container');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const toRegisterBtn = document.getElementById('to-register');
const toLoginBtn = document.getElementById('to-login');

const userDisplayName = document.getElementById('user-display-name');
const logoutBtn = document.getElementById('logout-btn');

// Stats Elements
const statTotal = document.getElementById('stat-total');
const statApplied = document.getElementById('stat-applied');
const statScheduled = document.getElementById('stat-scheduled');
const statSelected = document.getElementById('stat-selected');
const statRejected = document.getElementById('stat-rejected');

// Controls
const searchInput = document.getElementById('search-input');
const statusFilter = document.getElementById('status-filter');
const addAppBtn = document.getElementById('add-app-btn');
const applicationsGrid = document.getElementById('applications-grid');
const noAppsView = document.getElementById('no-apps-view');

// Modals
const addModal = document.getElementById('add-modal');
const addAppForm = document.getElementById('add-app-form');
const appStatusSelect = document.getElementById('app-status');
const interviewDateGroup = document.getElementById('interview-date-group');

const detailsModal = document.getElementById('details-modal');
const editAppForm = document.getElementById('edit-app-form');
const deleteAppBtn = document.getElementById('delete-app-btn');
const notesTimeline = document.getElementById('notes-timeline');
const addNoteForm = document.getElementById('add-note-form');
const noteInput = document.getElementById('note-input');

// API Helpers
async function apiRequest(endpoint, options = {}) {
    const headers = { ...options.headers };
    
    if (appState.token) {
        headers['Authorization'] = `Bearer ${appState.token}`;
    }
    
    if (options.body && !(options.body instanceof URLSearchParams)) {
        headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(options.body);
    }
    
    const response = await fetch(endpoint, { ...options, headers });
    
    if (response.status === 401 && endpoint !== '/api/auth/login') {
        logout();
        showToast('Session expired. Please log in again.', 'error');
        throw new Error('Unauthorized');
    }
    
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: 'An error occurred' }));
        throw new Error(errorData.detail || 'API request failed');
    }
    
    if (response.status === 204) return null;
    return response.json();
}

// Show Toast Notification
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let iconClass = 'fa-info-circle';
    if (type === 'success') iconClass = 'fa-check-circle';
    if (type === 'error') iconClass = 'fa-exclamation-circle';
    
    toast.innerHTML = `
        <i class="fa-solid ${iconClass}"></i>
        <span>${message}</span>
    `;
    
    container.appendChild(toast);
    
    // Trigger animation frame
    setTimeout(() => toast.classList.add('active'), 10);
    
    // Remove toast after duration
    setTimeout(() => {
        toast.classList.remove('active');
        setTimeout(() => toast.remove(), 400);
    }, 4000);
}

// App Initialization
async function initApp() {
    // Set default date picker value to today
    document.getElementById('app-applied-date').value = new Date().toISOString().split('T')[0];
    
    if (appState.token) {
        try {
            appState.user = await apiRequest('/api/users/me');
            showDashboard();
        } catch (err) {
            console.error('Failed to restore session:', err);
            logout();
        }
    } else {
        showAuth();
    }
}

// Page View Transitions
function showAuth() {
    authContainer.classList.remove('hidden');
    dashboardContainer.classList.add('hidden');
}

function showDashboard() {
    authContainer.classList.add('hidden');
    dashboardContainer.classList.remove('hidden');
    userDisplayName.textContent = appState.user.username;
    loadApplications();
}

function logout() {
    appState.token = null;
    appState.user = null;
    appState.applications = [];
    localStorage.removeItem('token');
    showAuth();
}

// Auth Actions
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;
    
    const params = new URLSearchParams();
    params.append('username', username);
    params.append('password', password);
    
    try {
        const response = await apiRequest('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: params
        });
        
        appState.token = response.access_token;
        localStorage.setItem('token', response.access_token);
        
        appState.user = await apiRequest('/api/users/me');
        showDashboard();
        showToast('Successfully logged in!', 'success');
        loginForm.reset();
    } catch (err) {
        showToast(err.message, 'error');
    }
});

registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('reg-username').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
    
    if (password.length < 8) {
        showToast('Password must be at least 8 characters long', 'error');
        return;
    }
    
    try {
        await apiRequest('/api/auth/register', {
            method: 'POST',
            body: { username, email, password }
        });
        
        showToast('Registration successful! Please log in.', 'success');
        registerForm.reset();
        toggleAuthForm('login');
    } catch (err) {
        showToast(err.message, 'error');
    }
});

function toggleAuthForm(view) {
    if (view === 'register') {
        loginForm.classList.remove('active');
        registerForm.classList.add('active');
    } else {
        registerForm.classList.remove('active');
        loginForm.classList.add('active');
    }
}

toRegisterBtn.addEventListener('click', () => toggleAuthForm('register'));
toLoginBtn.addEventListener('click', () => toggleAuthForm('login'));
logoutBtn.addEventListener('click', logout);

// Application CRUD Operations
async function loadApplications() {
    try {
        appState.applications = await apiRequest('/api/applications');
        renderDashboard();
    } catch (err) {
        showToast('Could not load applications: ' + err.message, 'error');
    }
}

function renderDashboard() {
    updateStats();
    renderApplicationsList();
}

function updateStats() {
    const apps = appState.applications;
    const stats = {
        total: apps.length,
        applied: apps.filter(a => a.status === 'Applied').length,
        scheduled: apps.filter(a => a.status === 'Interview Scheduled').length,
        selected: apps.filter(a => a.status === 'Selected').length,
        rejected: apps.filter(a => a.status === 'Rejected').length
    };
    
    statTotal.textContent = stats.total;
    statApplied.textContent = stats.applied;
    statScheduled.textContent = stats.scheduled;
    statSelected.textContent = stats.selected;
    statRejected.textContent = stats.rejected;
}

function renderApplicationsList() {
    const filteredApps = appState.applications.filter(app => {
        const matchesStatus = appState.currentFilter === 'all' || app.status === appState.currentFilter;
        const matchesSearch = app.company.toLowerCase().includes(appState.searchQuery) ||
                             app.role.toLowerCase().includes(appState.searchQuery);
        return matchesStatus && matchesSearch;
    });
    
    applicationsGrid.innerHTML = '';
    
    if (filteredApps.length === 0) {
        noAppsView.classList.remove('hidden');
        applicationsGrid.classList.add('hidden');
    } else {
        noAppsView.classList.add('hidden');
        applicationsGrid.classList.remove('hidden');
        
        // Sort: Interview Scheduled first, then date descending
        const sortedApps = [...filteredApps].sort((a, b) => {
            if (a.status === 'Interview Scheduled' && b.status !== 'Interview Scheduled') return -1;
            if (a.status !== 'Interview Scheduled' && b.status === 'Interview Scheduled') return 1;
            return new Date(b.applied_date) - new Date(a.applied_date);
        });

        sortedApps.forEach(app => {
            const card = document.createElement('div');
            card.className = 'app-card glass-panel';
            card.addEventListener('click', () => openDetailsModal(app.id));
            
            let statusBadgeClass = 'badge-applied';
            let statusIcon = 'fa-paper-plane';
            if (app.status === 'Interview Scheduled') {
                statusBadgeClass = 'badge-scheduled';
                statusIcon = 'fa-calendar-check';
            } else if (app.status === 'Selected') {
                statusBadgeClass = 'badge-selected';
                statusIcon = 'fa-circle-check';
            } else if (app.status === 'Rejected') {
                statusBadgeClass = 'badge-rejected';
                statusIcon = 'fa-circle-xmark';
            }
            
            // Format applied date
            const appliedDateFormatted = new Date(app.applied_date).toLocaleDateString(undefined, {
                month: 'short', day: 'numeric', year: 'numeric'
            });

            // Interview date preview
            let interviewPreview = '';
            if (app.interview_date) {
                const intDate = new Date(app.interview_date);
                const isPast = intDate < new Date();
                const intFormatted = intDate.toLocaleDateString(undefined, {
                    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                });
                interviewPreview = `
                    <div class="interview-date-tag" style="color: ${isPast ? 'var(--text-muted)' : 'var(--color-scheduled)'}">
                        <i class="fa-regular fa-clock"></i> ${intFormatted}
                    </div>
                `;
            }
            
            card.innerHTML = `
                <div>
                    <div class="app-card-header">
                        <span class="status-badge ${statusBadgeClass}"><i class="fa-solid ${statusIcon}"></i> ${app.status}</span>
                    </div>
                    <h3 class="company-name" title="${app.company}">${app.company}</h3>
                    <p class="job-role" title="${app.role}">${app.role}</p>
                </div>
                <div class="app-card-footer">
                    <span>Applied ${appliedDateFormatted}</span>
                    ${interviewPreview || `
                        <div class="notes-count-tag">
                            <i class="fa-regular fa-comment-dots"></i> ${app.notes ? app.notes.length : 0}
                        </div>
                    `}
                </div>
            `;
            applicationsGrid.appendChild(card);
        });
    }
}

// Filter and Search Events
searchInput.addEventListener('input', (e) => {
    appState.searchQuery = e.target.value.toLowerCase().trim();
    renderApplicationsList();
});

statusFilter.addEventListener('change', (e) => {
    appState.currentFilter = e.target.value;
    renderApplicationsList();
    syncActiveMetricCard();
});

// Click statistic cards to filter
document.querySelectorAll('.metric-card').forEach(card => {
    card.addEventListener('click', () => {
        const filterVal = card.getAttribute('data-filter');
        appState.currentFilter = filterVal === 'all' ? 'all' : filterVal;
        statusFilter.value = appState.currentFilter;
        renderApplicationsList();
        
        // Update active class visual styling
        document.querySelectorAll('.metric-card').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
    });
});

function syncActiveMetricCard() {
    document.querySelectorAll('.metric-card').forEach(c => c.classList.remove('active'));
    const matchedCard = document.querySelector(`.metric-card[data-filter="${appState.currentFilter}"]`);
    if (matchedCard) {
        matchedCard.classList.add('active');
    } else {
        document.querySelector('.metric-card[data-filter="all"]').classList.add('active');
    }
}

// Modal Toggle Handlers
function openModal(modal) {
    modal.classList.remove('hidden');
}

function closeModal(modal) {
    modal.classList.add('hidden');
    appState.selectedApp = null;
}

addAppBtn.addEventListener('click', () => {
    openModal(addModal);
});

// Show/Hide interview date in "Add App" based on status
appStatusSelect.addEventListener('change', (e) => {
    if (e.target.value === 'Interview Scheduled') {
        interviewDateGroup.style.display = 'block';
    } else {
        interviewDateGroup.style.display = 'none';
        document.getElementById('app-interview-date').value = '';
    }
});

// Close buttons on Modals
document.querySelectorAll('.close-modal-btn, .cancel-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const modalId = btn.getAttribute('data-modal');
        closeModal(document.getElementById(modalId));
    });
});

// Window clicks to close modals on overlay click
window.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-overlay')) {
        closeModal(e.target);
    }
});

// Add Job Form Submission
addAppForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const company = document.getElementById('app-company').value.trim();
    const role = document.getElementById('app-role').value.trim();
    const status = document.getElementById('app-status').value;
    const applied_date = document.getElementById('app-applied-date').value;
    const interview_date_val = document.getElementById('app-interview-date').value;
    
    const payload = {
        company,
        role,
        status,
        applied_date,
        interview_date: interview_date_val ? new Date(interview_date_val).toISOString() : null
    };
    
    try {
        await apiRequest('/api/applications', {
            method: 'POST',
            body: payload
        });
        showToast(`Added application for ${company}!`, 'success');
        addAppForm.reset();
        document.getElementById('app-applied-date').value = new Date().toISOString().split('T')[0];
        interviewDateGroup.style.display = 'none';
        closeModal(addModal);
        loadApplications();
    } catch (err) {
        showToast(err.message, 'error');
    }
});

// Details Modal Management
async function openDetailsModal(appId) {
    try {
        const app = await apiRequest(`/api/applications/${appId}`);
        appState.selectedApp = app;
        
        // Fill form fields
        document.getElementById('edit-app-id').value = app.id;
        document.getElementById('edit-company').value = app.company;
        document.getElementById('edit-role').value = app.role;
        document.getElementById('edit-status').value = app.status;
        document.getElementById('edit-applied-date').value = app.applied_date;
        
        // Handle header text
        document.getElementById('details-company').textContent = app.company;
        document.getElementById('details-role').textContent = app.role;
        
        // Handle datetime-local parsing safely
        const editIntDateInput = document.getElementById('edit-interview-date');
        if (app.interview_date) {
            const intDate = new Date(app.interview_date);
            // Formats to YYYY-MM-DDTHH:MM local format expected by datetime-local
            const offset = intDate.getTimezoneOffset();
            const localDate = new Date(intDate.getTime() - (offset * 60 * 1000));
            editIntDateInput.value = localDate.toISOString().slice(0, 16);
        } else {
            editIntDateInput.value = '';
        }
        
        renderNotes(app.notes);
        openModal(detailsModal);
    } catch (err) {
        showToast('Error fetching details: ' + err.message, 'error');
    }
}

// Edit Application Form Submission
editAppForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('edit-app-id').value;
    const company = document.getElementById('edit-company').value.trim();
    const role = document.getElementById('edit-role').value.trim();
    const status = document.getElementById('edit-status').value;
    const applied_date = document.getElementById('edit-applied-date').value;
    const interview_date_val = document.getElementById('edit-interview-date').value;
    
    const payload = {
        company,
        role,
        status,
        applied_date,
        interview_date: interview_date_val ? new Date(interview_date_val).toISOString() : null
    };
    
    try {
        const updated = await apiRequest(`/api/applications/${id}`, {
            method: 'PUT',
            body: payload
        });
        
        showToast('Application updated successfully', 'success');
        closeModal(detailsModal);
        loadApplications();
    } catch (err) {
        showToast(err.message, 'error');
    }
});

// Delete Application Handler
deleteAppBtn.addEventListener('click', async () => {
    if (!appState.selectedApp) return;
    
    const confirmDelete = confirm(`Are you sure you want to delete the application for ${appState.selectedApp.company}? This cannot be undone.`);
    if (!confirmDelete) return;
    
    try {
        await apiRequest(`/api/applications/${appState.selectedApp.id}`, {
            method: 'DELETE'
        });
        
        showToast('Application successfully deleted', 'success');
        closeModal(detailsModal);
        loadApplications();
    } catch (err) {
        showToast(err.message, 'error');
    }
});

// Note rendering
function renderNotes(notes) {
    notesTimeline.innerHTML = '';
    
    if (!notes || notes.length === 0) {
        notesTimeline.innerHTML = '<p class="text-muted" style="font-size:0.9rem; text-align:center; padding: 20px 0;">No notes logged yet. Log updates below.</p>';
        return;
    }
    
    notes.forEach(note => {
        const noteDiv = document.createElement('div');
        noteDiv.className = 'note-item';
        
        const noteDate = new Date(note.created_at).toLocaleString(undefined, {
            month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
        });
        
        noteDiv.innerHTML = `
            <div class="note-header">
                <span class="note-time"><i class="fa-regular fa-clock"></i> ${noteDate}</span>
                <button class="delete-note-btn" data-id="${note.id}" title="Delete Note">
                    <i class="fa-regular fa-trash-can"></i>
                </button>
            </div>
            <div class="note-content">${escapeHtml(note.content)}</div>
        `;
        
        // Bind note delete button
        noteDiv.querySelector('.delete-note-btn').addEventListener('click', async (e) => {
            e.stopPropagation();
            if (confirm('Delete this note?')) {
                await deleteNote(note.id);
            }
        });
        
        notesTimeline.appendChild(noteDiv);
    });
}

// Add Note Form Handler
addNoteForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!appState.selectedApp) return;
    
    const content = noteInput.value.trim();
    if (!content) return;
    
    try {
        const newNote = await apiRequest(`/api/applications/${appState.selectedApp.id}/notes`, {
            method: 'POST',
            body: { content }
        });
        
        // Insert at beginning of application's notes in state
        if (!appState.selectedApp.notes) appState.selectedApp.notes = [];
        appState.selectedApp.notes.unshift(newNote);
        
        renderNotes(appState.selectedApp.notes);
        noteInput.value = '';
        showToast('Note added!', 'success');
        
        // Reload dashboard application list to update counts
        loadApplications();
    } catch (err) {
        showToast(err.message, 'error');
    }
});

// Delete Note Helper
async function deleteNote(noteId) {
    try {
        await apiRequest(`/api/notes/${noteId}`, {
            method: 'DELETE'
        });
        
        // Remove from state
        if (appState.selectedApp && appState.selectedApp.notes) {
            appState.selectedApp.notes = appState.selectedApp.notes.filter(n => n.id !== noteId);
            renderNotes(appState.selectedApp.notes);
        }
        showToast('Note deleted', 'info');
        loadApplications();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// Utility HTML escape
function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, function(m) { return map[m]; });
}

// Initial fire
document.addEventListener('DOMContentLoaded', initApp);
