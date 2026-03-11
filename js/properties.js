// ============================================================
// Properties Module
// ============================================================

import supabase, { DEMO_MODE } from './supabase.js';
import { demoDb } from './demo.js';
import { openModal, closeModal, showToast, escHtml, getCurrentUser } from './app.js';
import { syncProperty } from './ical-sync.js';
import { loadTurnovers } from './turnovers.js';
import { loadTasks } from './tasks.js';

let properties = [];
let initialized = false;

export function initProperties() {
  if (initialized) return;
  initialized = true;
  document.getElementById('btn-add-property').addEventListener('click', () => showPropertyForm());
}

export async function loadProperties() {
  if (DEMO_MODE) {
    properties = demoDb.getProperties();
  } else {
    const { data, error } = await supabase.from('properties').select('*').order('name');
    if (error) { console.error('Load properties error:', error); return; }
    properties = data || [];
  }
  renderProperties();
}

export async function getPropertiesCount() { return properties.length; }
export function getPropertyOptions() { return properties.map(p => ({ id: p.id, name: p.name })); }
export function getPropertyName(id) { return properties.find(p => p.id === id)?.name || 'Unknown'; }
export function getPropertiesWithIcal() { return properties.filter(p => p.ical_url); }

function renderProperties() {
  const container = document.getElementById('properties-list');
  if (properties.length === 0) {
    container.innerHTML = '<p class="text-gray-400 text-sm col-span-full">No properties yet. Add your first property to get started.</p>';
    return;
  }

  container.innerHTML = properties.map(p => `
    <div class="property-card bg-white rounded-xl border border-gray-200 p-5" data-id="${p.id}">
      <div class="flex items-start justify-between mb-3">
        <div class="flex items-center gap-2">
          <div class="w-10 h-10 rounded-lg bg-ocean-100 flex items-center justify-center text-ocean-600 font-bold text-sm">
            ${escHtml(p.name.substring(0, 2).toUpperCase())}
          </div>
          <div>
            <h4 class="font-semibold text-gray-900">${escHtml(p.name)}</h4>
            <p class="text-xs text-gray-500">${escHtml(p.neighborhood || p.city || 'Naples, FL')}</p>
          </div>
        </div>
        <div class="flex gap-1">
          <button class="edit-property p-1.5 text-gray-400 hover:text-ocean-600 rounded-lg hover:bg-ocean-50 transition" data-id="${p.id}" title="Edit">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
          </button>
          <button class="delete-property p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition" data-id="${p.id}" title="Delete">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
          </button>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-2 text-sm">
        <div class="text-gray-500">Type: <span class="text-gray-700 capitalize">${escHtml(p.property_type || '-')}</span></div>
        <div class="text-gray-500">Beds/Baths: <span class="text-gray-700">${p.beds || 0}/${p.baths || 0}</span></div>
        <div class="text-gray-500">Pool: <span class="text-gray-700 capitalize">${escHtml(p.pool_type || 'none')}</span></div>
        <div class="text-gray-500">Lock: <span class="text-gray-700 capitalize">${escHtml((p.lock_type || '-').replace('_', ' '))}</span></div>
        ${p.nightly_rate ? `<div class="text-gray-500">Rate: <span class="text-gray-700">$${Number(p.nightly_rate).toFixed(0)}/night</span></div>` : ''}
      </div>
      ${p.hoa_rules ? `<div class="mt-3 text-xs text-amber-700 bg-amber-50 rounded-lg px-3 py-2">HOA: ${escHtml(p.hoa_rules.substring(0, 80))}${p.hoa_rules.length > 80 ? '...' : ''}</div>` : ''}
      ${p.ical_url ? `
        <div class="mt-2 flex items-center justify-between">
          <span class="text-xs text-green-600 flex items-center gap-1">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
            iCal connected
          </span>
          <button class="sync-property text-xs text-ocean-600 hover:text-ocean-700 font-medium flex items-center gap-1" data-id="${p.id}" data-ical="${escHtml(p.ical_url)}">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
            Sync Now
          </button>
        </div>
      ` : ''}
    </div>
  `).join('');

  container.querySelectorAll('.edit-property').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const prop = properties.find(p => p.id === btn.dataset.id);
      if (prop) showPropertyForm(prop);
    });
  });

  container.querySelectorAll('.sync-property').forEach(btn => {
    btn.addEventListener('click', async e => {
      e.stopPropagation();
      btn.textContent = 'Syncing...';
      btn.disabled = true;
      const result = await syncProperty(btn.dataset.id, btn.dataset.ical);
      showToast(result.message);
      btn.textContent = 'Sync Now';
      btn.disabled = false;
      if (result.created > 0) {
        await loadProperties();
        await loadTurnovers();
        await loadTasks();
      }
    });
  });

  container.querySelectorAll('.delete-property').forEach(btn => {
    btn.addEventListener('click', async e => {
      e.stopPropagation();
      if (!confirm('Delete this property? All turnovers and tasks for it will also be deleted.')) return;
      if (DEMO_MODE) {
        demoDb.deleteProperty(btn.dataset.id);
      } else {
        const { error } = await supabase.from('properties').delete().eq('id', btn.dataset.id);
        if (error) { showToast('Error deleting property'); return; }
      }
      showToast('Property deleted');
      await loadProperties();
    });
  });
}

function showPropertyForm(existing = null) {
  const isEdit = !!existing;
  const p = existing || {};

  const html = `
    <form id="property-form" class="space-y-4">
      <div>
        <label class="form-label">Property Name *</label>
        <input name="name" class="form-input" value="${escHtml(p.name || '')}" placeholder="e.g. Gulf Shore Condo #204" required>
      </div>
      <div>
        <label class="form-label">Address</label>
        <input name="address" class="form-input" value="${escHtml(p.address || '')}" placeholder="123 Gulf Shore Blvd">
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="form-label">City</label>
          <input name="city" class="form-input" value="${escHtml(p.city || 'Naples')}">
        </div>
        <div>
          <label class="form-label">Neighborhood</label>
          <input name="neighborhood" class="form-input" value="${escHtml(p.neighborhood || '')}" placeholder="e.g. Vanderbilt Beach">
        </div>
      </div>
      <div class="grid grid-cols-3 gap-3">
        <div>
          <label class="form-label">Beds</label>
          <input name="beds" type="number" min="0" class="form-input" value="${p.beds || 1}">
        </div>
        <div>
          <label class="form-label">Baths</label>
          <input name="baths" type="number" min="0" step="0.5" class="form-input" value="${p.baths || 1}">
        </div>
        <div>
          <label class="form-label">$/Night</label>
          <input name="nightly_rate" type="number" min="0" class="form-input" value="${p.nightly_rate || ''}">
        </div>
      </div>
      <div class="grid grid-cols-3 gap-3">
        <div>
          <label class="form-label">Type</label>
          <select name="property_type" class="form-select">
            <option value="condo" ${p.property_type === 'condo' ? 'selected' : ''}>Condo</option>
            <option value="house" ${p.property_type === 'house' ? 'selected' : ''}>House</option>
            <option value="villa" ${p.property_type === 'villa' ? 'selected' : ''}>Villa</option>
            <option value="townhouse" ${p.property_type === 'townhouse' ? 'selected' : ''}>Townhouse</option>
            <option value="duplex" ${p.property_type === 'duplex' ? 'selected' : ''}>Duplex</option>
            <option value="other" ${p.property_type === 'other' ? 'selected' : ''}>Other</option>
          </select>
        </div>
        <div>
          <label class="form-label">Pool</label>
          <select name="pool_type" class="form-select">
            <option value="none" ${p.pool_type === 'none' || !p.pool_type ? 'selected' : ''}>None</option>
            <option value="private" ${p.pool_type === 'private' ? 'selected' : ''}>Private</option>
            <option value="shared" ${p.pool_type === 'shared' ? 'selected' : ''}>Shared</option>
            <option value="community" ${p.pool_type === 'community' ? 'selected' : ''}>Community</option>
          </select>
        </div>
        <div>
          <label class="form-label">Lock</label>
          <select name="lock_type" class="form-select">
            <option value="smart_lock" ${p.lock_type === 'smart_lock' ? 'selected' : ''}>Smart Lock</option>
            <option value="lockbox" ${p.lock_type === 'lockbox' ? 'selected' : ''}>Lockbox</option>
            <option value="key_handoff" ${p.lock_type === 'key_handoff' ? 'selected' : ''}>Key Handoff</option>
            <option value="front_desk" ${p.lock_type === 'front_desk' ? 'selected' : ''}>Front Desk</option>
            <option value="other" ${p.lock_type === 'other' ? 'selected' : ''}>Other</option>
          </select>
        </div>
      </div>
      <div>
        <label class="form-label">HOA Rules / Notes</label>
        <textarea name="hoa_rules" class="form-input" rows="2" placeholder="e.g. No check-ins after 10pm, pool hours 8am-10pm">${escHtml(p.hoa_rules || '')}</textarea>
      </div>
      <div>
        <label class="form-label">Special Notes</label>
        <textarea name="special_notes" class="form-input" rows="2" placeholder="Anything the team should know">${escHtml(p.special_notes || '')}</textarea>
      </div>
      <div>
        <label class="form-label flex items-center gap-1.5">
          <svg class="w-4 h-4 text-ocean-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
          iCal Feed URL
        </label>
        <input name="ical_url" class="form-input" value="${escHtml(p.ical_url || '')}" placeholder="https://www.airbnb.com/calendar/ical/12345.ics?s=abc...">
        <p class="text-xs text-gray-400 mt-1">Paste your Airbnb or Vrbo iCal link to auto-sync turnovers</p>
      </div>
      <button type="submit" class="w-full bg-ocean-600 hover:bg-ocean-700 text-white font-semibold py-2.5 rounded-lg transition">
        ${isEdit ? 'Update Property' : 'Add Property'}
      </button>
    </form>
  `;

  openModal(isEdit ? 'Edit Property' : 'New Property', html);

  document.getElementById('property-form').addEventListener('submit', async e => {
    e.preventDefault();
    const form = new FormData(e.target);
    const record = {
      name: form.get('name'),
      address: form.get('address'),
      city: form.get('city'),
      neighborhood: form.get('neighborhood'),
      beds: parseInt(form.get('beds')) || 1,
      baths: parseFloat(form.get('baths')) || 1,
      nightly_rate: parseFloat(form.get('nightly_rate')) || null,
      property_type: form.get('property_type'),
      pool_type: form.get('pool_type'),
      lock_type: form.get('lock_type'),
      hoa_rules: form.get('hoa_rules'),
      special_notes: form.get('special_notes'),
      ical_url: form.get('ical_url') || null,
    };

    if (DEMO_MODE) {
      if (isEdit) demoDb.updateProperty(existing.id, record);
      else { record.user_id = getCurrentUser().id; demoDb.insertProperty(record); }
    } else {
      let error;
      if (isEdit) {
        ({ error } = await supabase.from('properties').update(record).eq('id', existing.id));
      } else {
        record.user_id = getCurrentUser().id;
        ({ error } = await supabase.from('properties').insert(record));
      }
      if (error) { showToast('Error: ' + error.message); return; }
    }

    showToast(isEdit ? 'Property updated' : 'Property added');
    closeModal();
    await loadProperties();
  });
}
