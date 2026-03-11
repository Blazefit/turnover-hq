// ============================================================
// TurnoverHQ - Main App Controller
// ============================================================

import supabase, { DEMO_MODE } from './supabase.js';
import { demoDb } from './demo.js';
import { initProperties, loadProperties, getPropertiesCount } from './properties.js';
import { initTurnovers, loadTurnovers, getTodayTurnoversCount, getUpcomingTurnovers } from './turnovers.js';
import { initTasks, loadTasks, getPendingTasksCount, getIssueCount, getActiveTasks } from './tasks.js';
import { initTeam, loadTeamMembers } from './team.js';
import { initChecklists, loadTemplates } from './checklists.js';

// ---- State ----
let currentUser = null;
let currentPage = 'dashboard';

// ---- Auth ----
async function handleLogin() {
  if (DEMO_MODE) { enterDemo(); return; }
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  if (!email || !password) return showAuthError('Please fill in all fields');
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return showAuthError(error.message);
  currentUser = data.user;
  showApp();
}

async function handleSignup() {
  if (DEMO_MODE) { enterDemo(); return; }
  const email = document.getElementById('signup-email').value.trim();
  const password = document.getElementById('signup-password').value;
  if (!email || !password) return showAuthError('Please fill in all fields');
  if (password.length < 6) return showAuthError('Password must be at least 6 characters');
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) return showAuthError(error.message);
  if (data.user && !data.user.confirmed_at) {
    showAuthSuccess('Account created! Check your email to confirm, then sign in.');
    document.getElementById('auth-signup').classList.add('hidden');
    document.getElementById('auth-login').classList.remove('hidden');
  } else {
    currentUser = data.user;
    showApp();
  }
}

function enterDemo() {
  currentUser = demoDb.getUser();
  showApp();
}

async function handleLogout() {
  if (!DEMO_MODE) await supabase.auth.signOut();
  currentUser = null;
  document.getElementById('app-screen').classList.add('hidden');
  document.getElementById('auth-screen').classList.remove('hidden');
}

function showAuthError(msg) {
  const el = document.getElementById('auth-error');
  el.textContent = msg;
  el.classList.remove('hidden');
  document.getElementById('auth-success').classList.add('hidden');
  setTimeout(() => el.classList.add('hidden'), 5000);
}

function showAuthSuccess(msg) {
  const el = document.getElementById('auth-success');
  el.textContent = msg;
  el.classList.remove('hidden');
  document.getElementById('auth-error').classList.add('hidden');
}

// ---- Navigation ----
export function navigate(page) {
  currentPage = page;
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
  document.getElementById(`page-${page}`)?.classList.remove('hidden');
  document.querySelectorAll('.nav-btn, .nav-btn-mobile').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.nav === page);
  });
  // Refresh data when entering each page so it's always current
  switch (page) {
    case 'dashboard': refreshDashboard(); break;
    case 'turnovers': loadTurnovers(); break;
    case 'tasks': loadTasks(); break;
    case 'properties': loadProperties(); break;
    case 'team': loadTeamMembers(); break;
    case 'checklists': loadTemplates(); break;
  }
}

// ---- Dashboard ----
async function refreshDashboard() {
  document.getElementById('stat-properties').textContent = await getPropertiesCount();
  document.getElementById('stat-today-turnovers').textContent = await getTodayTurnoversCount();
  document.getElementById('stat-pending-tasks').textContent = await getPendingTasksCount();
  document.getElementById('stat-issues').textContent = await getIssueCount();

  const upcoming = await getUpcomingTurnovers(5);
  const container = document.getElementById('dashboard-turnovers');
  if (upcoming.length === 0) {
    container.innerHTML = '<p class="text-gray-400 text-sm">No upcoming turnovers</p>';
  } else {
    container.innerHTML = upcoming.map(t => `
      <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
        <div>
          <div class="font-medium text-gray-900">${escHtml(t.properties?.name || 'Unknown')}</div>
          <div class="text-sm text-gray-500">${formatDate(t.checkout_date)}${t.checkin_date ? ' &rarr; ' + formatDate(t.checkin_date) : ''}</div>
        </div>
        <span class="status-badge status-${t.status}">${t.status.replace('_', ' ')}</span>
      </div>
    `).join('');
  }

  const active = await getActiveTasks(8);
  const tasksContainer = document.getElementById('dashboard-tasks');
  if (active.length === 0) {
    tasksContainer.innerHTML = '<p class="text-gray-400 text-sm">No active tasks</p>';
  } else {
    tasksContainer.innerHTML = active.map(t => `
      <div class="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
        <div class="task-type-icon task-type-${t.task_type}">${taskTypeEmoji(t.task_type)}</div>
        <div class="flex-1 min-w-0">
          <div class="font-medium text-gray-900 truncate">${escHtml(t.title)}</div>
          <div class="text-sm text-gray-500 truncate">${escHtml(t.properties?.name || '')}${t.team_members?.name ? ' &middot; ' + escHtml(t.team_members.name) : ''}</div>
        </div>
        <span class="status-badge status-${t.status}">${t.status.replace('_', ' ')}</span>
      </div>
    `).join('');
  }
}

// ---- Modal ----
export function openModal(title, bodyHtml) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = bodyHtml;
  document.getElementById('modal-overlay').classList.remove('hidden');
}

export function closeModal() {
  document.getElementById('modal-overlay').classList.add('hidden');
}

// ---- Toast ----
export function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.remove('hidden');
  toast.classList.add('show');
  setTimeout(() => { toast.classList.remove('show'); toast.classList.add('hidden'); }, 3000);
}

// ---- Helpers ----
export function escHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

export function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function taskTypeEmoji(type) {
  const map = { clean: '🧹', inspect: '🔍', pool: '🏊', restock: '📦', prep: '🔑', maintenance: '🔧', other: '📋' };
  return map[type] || '📋';
}

export function getCurrentUser() {
  return currentUser;
}

// ---- App Init ----
async function showApp() {
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('app-screen').classList.remove('hidden');
  document.getElementById('user-email').textContent = currentUser?.email || '';

  if (DEMO_MODE) {
    document.getElementById('user-email').textContent = 'Demo Mode';
  }

  initProperties();
  initTurnovers();
  initTasks();
  initTeam();
  initChecklists();

  await Promise.all([loadProperties(), loadTurnovers(), loadTasks(), loadTeamMembers(), loadTemplates()]);
  navigate('dashboard');
}

// ---- Boot ----
document.addEventListener('DOMContentLoaded', async () => {
  document.getElementById('btn-login').addEventListener('click', handleLogin);
  document.getElementById('btn-signup').addEventListener('click', handleSignup);
  document.getElementById('btn-logout').addEventListener('click', handleLogout);
  document.getElementById('show-signup').addEventListener('click', e => {
    e.preventDefault();
    document.getElementById('auth-login').classList.add('hidden');
    document.getElementById('auth-signup').classList.remove('hidden');
    document.getElementById('auth-error').classList.add('hidden');
  });
  document.getElementById('show-login').addEventListener('click', e => {
    e.preventDefault();
    document.getElementById('auth-signup').classList.add('hidden');
    document.getElementById('auth-login').classList.remove('hidden');
    document.getElementById('auth-error').classList.add('hidden');
  });
  document.getElementById('login-password').addEventListener('keydown', e => { if (e.key === 'Enter') handleLogin(); });
  document.getElementById('signup-password').addEventListener('keydown', e => { if (e.key === 'Enter') handleSignup(); });

  document.querySelectorAll('[data-nav]').forEach(btn => {
    btn.addEventListener('click', () => navigate(btn.dataset.nav));
  });

  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('modal-overlay').addEventListener('click', e => {
    if (e.target === document.getElementById('modal-overlay')) closeModal();
  });

  // Demo mode: show a banner on the auth screen
  if (DEMO_MODE) {
    document.getElementById('auth-success').textContent = 'Demo Mode — Click Sign In to explore with sample Naples data';
    document.getElementById('auth-success').classList.remove('hidden');
  }

  // Check existing session (Supabase only)
  if (!DEMO_MODE) {
    const { data: { session } } = await supabase.auth.getSession();
    if (session) { currentUser = session.user; showApp(); }
  }
});
