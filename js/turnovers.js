// ============================================================
// Turnovers Module
// ============================================================

import supabase, { DEMO_MODE } from './supabase.js';
import { demoDb } from './demo.js';
import { openModal, closeModal, showToast, escHtml, formatDate, getCurrentUser, navigate } from './app.js';
import { getPropertyOptions, getPropertiesWithIcal } from './properties.js';
import { loadTasks } from './tasks.js';
import { syncAllProperties } from './ical-sync.js';

let turnovers = [];
let currentFilter = 'all';
let initialized = false;

export function initTurnovers() {
  if (initialized) return;
  initialized = true;
  document.getElementById('btn-add-turnover').addEventListener('click', () => showTurnoverForm());
  document.getElementById('btn-sync-ical')?.addEventListener('click', handleSyncAll);
  document.querySelectorAll('.turnover-filter').forEach(btn => {
    btn.addEventListener('click', () => {
      currentFilter = btn.dataset.filter;
      document.querySelectorAll('.turnover-filter').forEach(b => b.classList.toggle('active', b === btn));
      renderTurnovers();
    });
  });
}

async function handleSyncAll() {
  const icalProperties = getPropertiesWithIcal();
  if (icalProperties.length === 0) {
    showToast('No properties have iCal URLs. Add one in property settings.');
    return;
  }

  const btn = document.getElementById('btn-sync-ical');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<svg class="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg> Syncing...';
  }

  const results = await syncAllProperties(icalProperties);
  const totalCreated = results.reduce((sum, r) => sum + (r.created || 0), 0);

  if (totalCreated > 0) {
    showToast(`Sync complete: ${totalCreated} new turnover${totalCreated > 1 ? 's' : ''} imported`);
  } else {
    showToast('Sync complete: all calendars up to date');
  }

  if (btn) {
    btn.disabled = false;
    btn.innerHTML = '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg> Sync iCal';
  }
}

export async function loadTurnovers() {
  if (DEMO_MODE) {
    turnovers = demoDb.getTurnovers();
  } else {
    const { data, error } = await supabase.from('turnovers').select('*, properties(name)').order('checkout_date', { ascending: true });
    if (error) { console.error('Load turnovers error:', error); return; }
    turnovers = data || [];
  }
  renderTurnovers();
}

export async function getTodayTurnoversCount() {
  const today = new Date().toISOString().split('T')[0];
  return turnovers.filter(t => t.checkout_date === today).length;
}

export async function getUpcomingTurnovers(limit = 5) {
  const today = new Date().toISOString().split('T')[0];
  return turnovers.filter(t => t.checkout_date >= today && t.status !== 'completed').slice(0, limit);
}

function getFiltered() {
  if (currentFilter === 'all') return turnovers;
  return turnovers.filter(t => t.status === currentFilter);
}

function renderTurnovers() {
  const container = document.getElementById('turnovers-list');
  const filtered = getFiltered();

  if (filtered.length === 0) {
    container.innerHTML = '<p class="text-gray-400 text-sm">No turnovers match this filter.</p>';
    return;
  }

  const today = new Date().toISOString().split('T')[0];

  container.innerHTML = filtered.map(t => {
    const isToday = t.checkout_date === today;
    const isPast = t.checkout_date < today;
    return `
    <div class="bg-white rounded-xl border border-gray-200 p-5 ${isToday ? 'ring-2 ring-ocean-400' : ''}">
      <div class="flex items-start justify-between mb-3">
        <div>
          <div class="flex items-center gap-2">
            <h4 class="font-semibold text-gray-900">${escHtml(t.properties?.name || 'Unknown Property')}</h4>
            ${isToday ? '<span class="text-xs font-bold text-ocean-600 bg-ocean-100 px-2 py-0.5 rounded-full">TODAY</span>' : ''}
          </div>
          <div class="text-sm text-gray-500 mt-1">
            Checkout: <span class="font-medium ${isPast ? 'text-gray-400' : 'text-gray-700'}">${formatDate(t.checkout_date)}</span>
            ${t.checkin_date ? ` &rarr; Check-in: <span class="font-medium text-gray-700">${formatDate(t.checkin_date)}</span>` : ''}
          </div>
        </div>
        <div class="flex items-center gap-2">
          <span class="status-badge status-${t.status}">${t.status.replace('_', ' ')}</span>
          <button class="delete-turnover p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition" data-id="${t.id}" title="Delete">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
          </button>
        </div>
      </div>
      ${t.guest_name_out || t.guest_name_in ? `
        <div class="text-sm text-gray-500">
          ${t.guest_name_out ? `Guest out: <span class="text-gray-700">${escHtml(t.guest_name_out)}</span>` : ''}
          ${t.guest_name_out && t.guest_name_in ? ' &middot; ' : ''}
          ${t.guest_name_in ? `Guest in: <span class="text-gray-700">${escHtml(t.guest_name_in)}</span>` : ''}
        </div>
      ` : ''}
      ${t.notes ? `<div class="text-sm text-gray-500 mt-1">${escHtml(t.notes)}</div>` : ''}
    </div>
  `}).join('');

  container.querySelectorAll('.delete-turnover').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (!confirm('Delete this turnover and all its tasks?')) return;
      if (DEMO_MODE) {
        demoDb.deleteTurnover(btn.dataset.id);
      } else {
        const { error } = await supabase.from('turnovers').delete().eq('id', btn.dataset.id);
        if (error) { showToast('Error deleting turnover'); return; }
      }
      showToast('Turnover deleted');
      await loadTurnovers();
      await loadTasks();
    });
  });
}

function showTurnoverForm() {
  const props = getPropertyOptions();
  if (props.length === 0) {
    showToast('Add a property first before creating a turnover');
    return;
  }

  const today = new Date().toISOString().split('T')[0];

  const html = `
    <form id="turnover-form" class="space-y-4">
      <div>
        <label class="form-label">Property *</label>
        <select name="property_id" class="form-select" required>
          ${props.map(p => `<option value="${p.id}">${escHtml(p.name)}</option>`).join('')}
        </select>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="form-label">Checkout Date *</label>
          <input name="checkout_date" type="date" class="form-input" value="${today}" required>
        </div>
        <div>
          <label class="form-label">Check-in Date</label>
          <input name="checkin_date" type="date" class="form-input">
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="form-label">Guest Out</label>
          <input name="guest_name_out" class="form-input" placeholder="Departing guest name">
        </div>
        <div>
          <label class="form-label">Guest In</label>
          <input name="guest_name_in" class="form-input" placeholder="Arriving guest name">
        </div>
      </div>
      <div>
        <label class="form-label">Notes</label>
        <textarea name="notes" class="form-input" rows="2" placeholder="Any special instructions"></textarea>
      </div>
      <div class="bg-ocean-50 rounded-lg p-3 text-sm text-ocean-700">
        A task chain (Clean &rarr; Inspect &rarr; Pool &rarr; Restock &rarr; Prep) will be auto-generated.
      </div>
      <button type="submit" class="w-full bg-ocean-600 hover:bg-ocean-700 text-white font-semibold py-2.5 rounded-lg transition">
        Create Turnover
      </button>
    </form>
  `;

  openModal('New Turnover', html);

  document.getElementById('turnover-form').addEventListener('submit', async e => {
    e.preventDefault();
    const form = new FormData(e.target);
    const record = {
      user_id: getCurrentUser().id,
      property_id: form.get('property_id'),
      checkout_date: form.get('checkout_date'),
      checkin_date: form.get('checkin_date') || null,
      guest_name_out: form.get('guest_name_out') || null,
      guest_name_in: form.get('guest_name_in') || null,
      notes: form.get('notes') || null,
      status: 'upcoming',
    };

    if (DEMO_MODE) {
      demoDb.insertTurnover(record);
    } else {
      const { error } = await supabase.from('turnovers').insert(record);
      if (error) { showToast('Error: ' + error.message); return; }
    }

    showToast('Turnover created with task chain');
    closeModal();
    await loadTurnovers();
    if (DEMO_MODE) {
      await loadTasks();
    } else {
      setTimeout(() => loadTasks(), 500);
    }
  });
}
