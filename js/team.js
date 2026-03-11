// ============================================================
// Team Module
// ============================================================

import supabase, { DEMO_MODE } from './supabase.js';
import { demoDb } from './demo.js';
import { openModal, closeModal, showToast, escHtml, getCurrentUser } from './app.js';

let teamMembers = [];
let initialized = false;

export function initTeam() {
  if (initialized) return;
  initialized = true;
  document.getElementById('btn-add-team').addEventListener('click', () => showTeamForm());
}

export async function loadTeamMembers() {
  if (DEMO_MODE) {
    teamMembers = demoDb.getTeamMembers();
  } else {
    const { data, error } = await supabase.from('team_members').select('*').order('name');
    if (error) { console.error('Load team error:', error); return; }
    teamMembers = data || [];
  }
  renderTeam();
}

function renderTeam() {
  const container = document.getElementById('team-list');
  if (teamMembers.length === 0) {
    container.innerHTML = '<p class="text-gray-400 text-sm col-span-full">No team members yet. Add your cleaners, pool techs, and contractors.</p>';
    return;
  }

  const roleIcons = { cleaner: '🧹', inspector: '🔍', pool_tech: '🏊', handyman: '🔧', manager: '👔', other: '👤' };

  container.innerHTML = teamMembers.map(m => `
    <div class="bg-white rounded-xl border border-gray-200 p-5 property-card">
      <div class="flex items-start justify-between mb-3">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-lg">
            ${roleIcons[m.role] || '👤'}
          </div>
          <div>
            <h4 class="font-semibold text-gray-900">${escHtml(m.name)}</h4>
            <span class="role-badge role-${m.role}">${m.role.replace('_', ' ')}</span>
          </div>
        </div>
        <div class="flex gap-1">
          <button class="edit-team p-1.5 text-gray-400 hover:text-ocean-600 rounded-lg hover:bg-ocean-50 transition" data-id="${m.id}" title="Edit">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
          </button>
          <button class="delete-team p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition" data-id="${m.id}" title="Remove">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
          </button>
        </div>
      </div>
      <div class="space-y-1 text-sm">
        ${m.phone ? `<div class="flex items-center gap-2 text-gray-600"><svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/></svg>${escHtml(m.phone)}</div>` : ''}
        ${m.email ? `<div class="flex items-center gap-2 text-gray-600"><svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>${escHtml(m.email)}</div>` : ''}
        ${m.notes ? `<div class="text-gray-400 mt-2 text-xs">${escHtml(m.notes)}</div>` : ''}
      </div>
      ${!m.active ? '<div class="mt-2 text-xs text-red-500 font-medium">Inactive</div>' : ''}
    </div>
  `).join('');

  container.querySelectorAll('.edit-team').forEach(btn => {
    btn.addEventListener('click', () => {
      const member = teamMembers.find(m => m.id === btn.dataset.id);
      if (member) showTeamForm(member);
    });
  });

  container.querySelectorAll('.delete-team').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (!confirm('Remove this team member?')) return;
      if (DEMO_MODE) {
        demoDb.deleteTeamMember(btn.dataset.id);
      } else {
        const { error } = await supabase.from('team_members').delete().eq('id', btn.dataset.id);
        if (error) { showToast('Error removing team member'); return; }
      }
      showToast('Team member removed');
      await loadTeamMembers();
    });
  });
}

function showTeamForm(existing = null) {
  const isEdit = !!existing;
  const m = existing || {};

  const html = `
    <form id="team-form" class="space-y-4">
      <div>
        <label class="form-label">Name *</label>
        <input name="name" class="form-input" value="${escHtml(m.name || '')}" placeholder="Full name" required>
      </div>
      <div>
        <label class="form-label">Role *</label>
        <select name="role" class="form-select" required>
          <option value="cleaner" ${m.role === 'cleaner' ? 'selected' : ''}>Cleaner</option>
          <option value="inspector" ${m.role === 'inspector' ? 'selected' : ''}>Inspector</option>
          <option value="pool_tech" ${m.role === 'pool_tech' ? 'selected' : ''}>Pool Tech</option>
          <option value="handyman" ${m.role === 'handyman' ? 'selected' : ''}>Handyman</option>
          <option value="manager" ${m.role === 'manager' ? 'selected' : ''}>Manager</option>
          <option value="other" ${m.role === 'other' ? 'selected' : ''}>Other</option>
        </select>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="form-label">Phone</label>
          <input name="phone" type="tel" class="form-input" value="${escHtml(m.phone || '')}" placeholder="(239) 555-0123">
        </div>
        <div>
          <label class="form-label">Email</label>
          <input name="email" type="email" class="form-input" value="${escHtml(m.email || '')}" placeholder="name@email.com">
        </div>
      </div>
      <div>
        <label class="form-label">Notes</label>
        <textarea name="notes" class="form-input" rows="2" placeholder="Specialties, availability, etc.">${escHtml(m.notes || '')}</textarea>
      </div>
      ${isEdit ? `
        <div class="flex items-center gap-2">
          <input type="checkbox" name="active" id="team-active" ${m.active !== false ? 'checked' : ''} class="rounded">
          <label for="team-active" class="text-sm text-gray-700">Active</label>
        </div>
      ` : ''}
      <button type="submit" class="w-full bg-ocean-600 hover:bg-ocean-700 text-white font-semibold py-2.5 rounded-lg transition">
        ${isEdit ? 'Update Member' : 'Add Member'}
      </button>
    </form>
  `;

  openModal(isEdit ? 'Edit Team Member' : 'Add Team Member', html);

  document.getElementById('team-form').addEventListener('submit', async e => {
    e.preventDefault();
    const form = new FormData(e.target);
    const record = {
      name: form.get('name'),
      role: form.get('role'),
      phone: form.get('phone') || null,
      email: form.get('email') || null,
      notes: form.get('notes') || null,
    };

    if (isEdit) record.active = !!form.get('active');

    if (DEMO_MODE) {
      if (isEdit) demoDb.updateTeamMember(existing.id, record);
      else { record.user_id = getCurrentUser().id; demoDb.insertTeamMember(record); }
    } else {
      let error;
      if (isEdit) {
        ({ error } = await supabase.from('team_members').update(record).eq('id', existing.id));
      } else {
        record.user_id = getCurrentUser().id;
        ({ error } = await supabase.from('team_members').insert(record));
      }
      if (error) { showToast('Error: ' + error.message); return; }
    }

    showToast(isEdit ? 'Team member updated' : 'Team member added');
    closeModal();
    await loadTeamMembers();
  });
}
