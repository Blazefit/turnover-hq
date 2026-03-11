// ============================================================
// Tasks Module
// ============================================================

import supabase, { DEMO_MODE } from './supabase.js';
import { demoDb } from './demo.js';
import { openModal, closeModal, showToast, escHtml, formatDate, taskTypeEmoji, getCurrentUser } from './app.js';
import { loadTurnovers } from './turnovers.js';
import { getTaskChecklistItems, toggleChecklistItem, getTaskPhotos, uploadTaskPhoto, deleteTaskPhoto, getPhotoUrl } from './checklists.js';

let tasks = [];
let teamMembers = [];
let currentFilter = 'all';
let initialized = false;
let expandedTasks = new Set(); // Track which task cards are expanded

export function initTasks() {
  if (initialized) return;
  initialized = true;
  document.querySelectorAll('.task-filter').forEach(btn => {
    btn.addEventListener('click', () => {
      currentFilter = btn.dataset.taskFilter;
      document.querySelectorAll('.task-filter').forEach(b => b.classList.toggle('active', b === btn));
      renderTasks();
    });
  });
}

export async function loadTasks() {
  if (DEMO_MODE) {
    tasks = demoDb.getTasks();
    teamMembers = demoDb.getActiveTeamMembers();
  } else {
    const { data, error } = await supabase
      .from('tasks')
      .select('*, properties(name), team_members(name), turnovers(checkout_date, checkin_date)')
      .order('due_date', { ascending: true })
      .order('sort_order', { ascending: true });
    if (error) { console.error('Load tasks error:', error); return; }
    tasks = data || [];
    const { data: tm } = await supabase.from('team_members').select('id, name, role').eq('active', true).order('name');
    teamMembers = tm || [];
  }
  renderTasks();
}

export async function getPendingTasksCount() {
  return tasks.filter(t => t.status === 'pending' || t.status === 'in_progress').length;
}

export async function getIssueCount() {
  return tasks.filter(t => t.status === 'issue').length;
}

export async function getActiveTasks(limit = 8) {
  return tasks.filter(t => t.status === 'pending' || t.status === 'in_progress').slice(0, limit);
}

function getFiltered() {
  if (currentFilter === 'all') return tasks;
  return tasks.filter(t => t.status === currentFilter);
}

function renderTasks() {
  const container = document.getElementById('tasks-list');
  const filtered = getFiltered();

  if (filtered.length === 0) {
    container.innerHTML = '<p class="text-gray-400 text-sm">No tasks match this filter.</p>';
    return;
  }

  const grouped = {};
  for (const t of filtered) {
    const key = t.due_date || 'unscheduled';
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(t);
  }

  let html = '';
  for (const [date, dateTasks] of Object.entries(grouped)) {
    html += `
      <div class="mb-6">
        <h3 class="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
          ${date === 'unscheduled' ? 'Unscheduled' : formatDate(date)}
        </h3>
        <div class="space-y-2">
          ${dateTasks.map(t => renderTaskCard(t)).join('')}
        </div>
      </div>
    `;
  }
  container.innerHTML = html;

  // Status change
  container.querySelectorAll('.task-status-select').forEach(sel => {
    sel.addEventListener('change', async () => {
      const taskId = sel.dataset.id;
      const newStatus = sel.value;
      const updates = { status: newStatus };
      if (newStatus === 'done') updates.completed_at = new Date().toISOString();
      else updates.completed_at = null;

      if (DEMO_MODE) {
        demoDb.updateTask(taskId, updates);
      } else {
        const { error } = await supabase.from('tasks').update(updates).eq('id', taskId);
        if (error) { showToast('Error updating task'); return; }
      }
      showToast(`Task marked ${newStatus.replace('_', ' ')}`);
      await loadTasks();
      await loadTurnovers();
    });
  });

  container.querySelectorAll('.task-assign-btn').forEach(btn => {
    btn.addEventListener('click', () => showAssignModal(btn.dataset.id));
  });

  container.querySelectorAll('.task-notes-btn').forEach(btn => {
    btn.addEventListener('click', () => showNotesModal(btn.dataset.id));
  });

  // Expand/collapse toggle
  container.querySelectorAll('.task-expand-btn').forEach(btn => {
    btn.addEventListener('click', () => toggleTaskExpand(btn.dataset.id));
  });

  // Load detail panels for already-expanded tasks
  expandedTasks.forEach(taskId => loadTaskDetail(taskId));
}

function renderTaskCard(t) {
  const statusColors = {
    pending: 'border-l-gray-300',
    in_progress: 'border-l-amber-400',
    done: 'border-l-green-500',
    issue: 'border-l-red-500',
    skipped: 'border-l-gray-200',
  };
  const isExpanded = expandedTasks.has(t.id);

  return `
    <div class="bg-white rounded-lg border border-gray-200 border-l-4 ${statusColors[t.status] || ''} task-card ${isExpanded ? 'task-card-expanded' : ''}" data-task-id="${t.id}">
      <div class="p-4">
        <div class="flex items-center gap-3">
          <div class="task-type-icon task-type-${t.task_type}">${taskTypeEmoji(t.task_type)}</div>
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="font-medium text-gray-900">${escHtml(t.title)}</span>
              <span class="status-badge status-${t.status} text-[10px]">${t.status.replace('_', ' ')}</span>
            </div>
            <div class="text-sm text-gray-500 flex items-center gap-2 mt-0.5">
              <span>${escHtml(t.properties?.name || '')}</span>
              ${t.team_members?.name ? `<span>&middot;</span><span class="text-ocean-600">${escHtml(t.team_members.name)}</span>` : '<span class="text-amber-500 italic">Unassigned</span>'}
            </div>
            ${t.notes ? `<div class="text-xs text-gray-400 mt-1">${escHtml(t.notes.substring(0, 80))}${t.notes.length > 80 ? '...' : ''}</div>` : ''}
          </div>
          <div class="flex items-center gap-1.5 flex-shrink-0">
            <select class="task-status-select form-select text-xs py-1 px-2 w-auto" data-id="${t.id}">
              <option value="pending" ${t.status === 'pending' ? 'selected' : ''}>Pending</option>
              <option value="in_progress" ${t.status === 'in_progress' ? 'selected' : ''}>In Progress</option>
              <option value="done" ${t.status === 'done' ? 'selected' : ''}>Done</option>
              <option value="issue" ${t.status === 'issue' ? 'selected' : ''}>Issue</option>
              <option value="skipped" ${t.status === 'skipped' ? 'selected' : ''}>Skipped</option>
            </select>
            <button class="task-assign-btn p-1.5 text-gray-400 hover:text-ocean-600 rounded hover:bg-ocean-50 transition" data-id="${t.id}" title="Assign">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
            </button>
            <button class="task-notes-btn p-1.5 text-gray-400 hover:text-ocean-600 rounded hover:bg-ocean-50 transition" data-id="${t.id}" title="Notes">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
            </button>
            <button class="task-expand-btn p-1.5 text-gray-400 hover:text-ocean-600 rounded hover:bg-ocean-50 transition" data-id="${t.id}" title="Checklist & Photos">
              <svg class="w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
            </button>
          </div>
        </div>
      </div>
      <!-- Expandable detail panel -->
      <div id="task-detail-${t.id}" class="task-detail-panel ${isExpanded ? '' : 'hidden'}" data-task-id="${t.id}">
        <div class="px-4 pb-4">
          <div class="border-t border-gray-100 pt-3">
            <div class="text-xs text-gray-400 text-center py-2">Loading...</div>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ---- Expand/Collapse + Checklist/Photo Detail ----

function toggleTaskExpand(taskId) {
  const panel = document.getElementById(`task-detail-${taskId}`);
  if (!panel) return;

  if (expandedTasks.has(taskId)) {
    expandedTasks.delete(taskId);
    panel.classList.add('hidden');
    panel.closest('.task-card')?.classList.remove('task-card-expanded');
    // Rotate chevron back
    const btn = panel.closest('.task-card')?.querySelector('.task-expand-btn svg');
    if (btn) btn.classList.remove('rotate-180');
  } else {
    expandedTasks.add(taskId);
    panel.classList.remove('hidden');
    panel.closest('.task-card')?.classList.add('task-card-expanded');
    const btn = panel.closest('.task-card')?.querySelector('.task-expand-btn svg');
    if (btn) btn.classList.add('rotate-180');
    loadTaskDetail(taskId);
  }
}

async function loadTaskDetail(taskId) {
  const panel = document.getElementById(`task-detail-${taskId}`);
  if (!panel) return;

  const [checklistItems, photos] = await Promise.all([
    getTaskChecklistItems(taskId),
    getTaskPhotos(taskId),
  ]);

  const totalItems = checklistItems.length;
  const checkedItems = checklistItems.filter(i => i.checked).length;
  const progressPct = totalItems > 0 ? Math.round((checkedItems / totalItems) * 100) : 0;

  let html = `<div class="border-t border-gray-100 pt-3 space-y-4">`;

  // Checklist section
  html += `<div>
    <div class="flex items-center justify-between mb-2">
      <h5 class="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1.5">
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"/></svg>
        Checklist
      </h5>
      ${totalItems > 0 ? `<span class="text-xs font-medium ${progressPct === 100 ? 'text-green-600' : 'text-gray-400'}">${checkedItems}/${totalItems}</span>` : ''}
    </div>`;

  if (totalItems > 0) {
    // Progress bar
    html += `<div class="checklist-progress-track mb-2">
      <div class="checklist-progress-bar ${progressPct === 100 ? 'checklist-progress-done' : ''}" style="width: ${progressPct}%"></div>
    </div>`;

    html += `<div class="space-y-1">`;
    for (const item of checklistItems) {
      html += `
        <label class="checklist-item flex items-center gap-2 p-1.5 rounded-md hover:bg-gray-50 cursor-pointer ${item.checked ? 'checklist-item-checked' : ''}">
          <input type="checkbox" class="task-checklist-checkbox rounded text-ocean-600 focus:ring-ocean-500" data-item-id="${item.id}" data-task-id="${taskId}" ${item.checked ? 'checked' : ''}>
          <span class="text-sm ${item.checked ? 'line-through text-gray-400' : 'text-gray-700'}">${escHtml(item.label)}</span>
          ${item.photo_required ? '<span class="text-xs text-ocean-500 ml-auto flex-shrink-0">📷 required</span>' : ''}
        </label>`;
    }
    html += `</div>`;
  } else {
    html += `<p class="text-xs text-gray-400 italic">No checklist items. Create a template in Checklists to auto-populate.</p>`;
  }
  html += `</div>`;

  // Photos section
  html += `<div>
    <div class="flex items-center justify-between mb-2">
      <h5 class="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1.5">
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
        Photos
        ${photos.length > 0 ? `<span class="text-gray-400">(${photos.length})</span>` : ''}
      </h5>
      <label class="photo-upload-label text-xs text-ocean-600 hover:text-ocean-700 font-medium cursor-pointer flex items-center gap-1">
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
        Upload
        <input type="file" class="photo-upload-input hidden" data-task-id="${taskId}" accept="image/*" multiple>
      </label>
    </div>`;

  if (photos.length > 0) {
    html += `<div class="photo-grid">`;
    for (const photo of photos) {
      const url = getPhotoUrl(photo.storage_path);
      html += `
        <div class="photo-thumb-container group">
          <img src="${url}" alt="${escHtml(photo.caption || 'Task photo')}" class="photo-thumb" onclick="window.open('${url}', '_blank')">
          <button class="photo-delete-btn opacity-0 group-hover:opacity-100" data-photo-id="${photo.id}" data-storage-path="${escHtml(photo.storage_path)}" data-task-id="${taskId}" title="Delete photo">
            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
          ${photo.caption ? `<div class="text-[10px] text-gray-400 truncate mt-0.5">${escHtml(photo.caption)}</div>` : ''}
        </div>`;
    }
    html += `</div>`;
  } else {
    html += `<p class="text-xs text-gray-400 italic">No photos yet. Upload verification photos above.</p>`;
  }
  html += `</div>`;

  html += `</div>`;

  panel.querySelector('.px-4.pb-4').innerHTML = html;

  // Attach checklist toggle handlers
  panel.querySelectorAll('.task-checklist-checkbox').forEach(cb => {
    cb.addEventListener('change', async () => {
      const itemId = cb.dataset.itemId;
      await toggleChecklistItem(itemId, cb.checked);
      // Refresh the detail panel
      await loadTaskDetail(taskId);
    });
  });

  // Attach photo upload handler
  panel.querySelectorAll('.photo-upload-input').forEach(input => {
    input.addEventListener('change', async (e) => {
      const files = e.target.files;
      if (!files || files.length === 0) return;
      for (const file of files) {
        await uploadTaskPhoto(taskId, file);
      }
      showToast(`${files.length} photo${files.length > 1 ? 's' : ''} uploaded`);
      await loadTaskDetail(taskId);
    });
  });

  // Attach photo delete handlers
  panel.querySelectorAll('.photo-delete-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (!confirm('Delete this photo?')) return;
      await deleteTaskPhoto(btn.dataset.photoId, btn.dataset.storagePath);
      showToast('Photo deleted');
      await loadTaskDetail(taskId);
    });
  });
}

function showAssignModal(taskId) {
  const task = tasks.find(t => t.id === taskId);
  if (!task) return;

  const roleMap = {
    clean: 'cleaner', inspect: 'inspector', pool: 'pool_tech',
    restock: 'cleaner', prep: 'cleaner', maintenance: 'handyman',
  };
  const preferredRole = roleMap[task.task_type];

  const sorted = [...teamMembers].sort((a, b) => {
    if (a.role === preferredRole && b.role !== preferredRole) return -1;
    if (b.role === preferredRole && a.role !== preferredRole) return 1;
    return a.name.localeCompare(b.name);
  });

  const html = `
    <form id="assign-form" class="space-y-4">
      <p class="text-sm text-gray-500">Assign <strong>${escHtml(task.title)}</strong> at ${escHtml(task.properties?.name || '')}</p>
      <div>
        <label class="form-label">Team Member</label>
        <select name="assigned_to" class="form-select">
          <option value="">Unassigned</option>
          ${sorted.map(m => `
            <option value="${m.id}" ${task.assigned_to === m.id ? 'selected' : ''}>
              ${escHtml(m.name)} (${m.role.replace('_', ' ')})${m.role === preferredRole ? ' ★' : ''}
            </option>
          `).join('')}
        </select>
      </div>
      ${teamMembers.length === 0 ? '<p class="text-amber-600 text-sm">No team members yet. Add team members first.</p>' : ''}
      <button type="submit" class="w-full bg-ocean-600 hover:bg-ocean-700 text-white font-semibold py-2.5 rounded-lg transition">
        Update Assignment
      </button>
    </form>
  `;

  openModal('Assign Task', html);

  document.getElementById('assign-form').addEventListener('submit', async e => {
    e.preventDefault();
    const assignedTo = new FormData(e.target).get('assigned_to') || null;
    if (DEMO_MODE) {
      demoDb.updateTask(taskId, { assigned_to: assignedTo });
    } else {
      const { error } = await supabase.from('tasks').update({ assigned_to: assignedTo }).eq('id', taskId);
      if (error) { showToast('Error assigning task'); return; }
    }
    showToast('Task assignment updated');
    closeModal();
    await loadTasks();
  });
}

function showNotesModal(taskId) {
  const task = tasks.find(t => t.id === taskId);
  if (!task) return;

  const html = `
    <form id="notes-form" class="space-y-4">
      <p class="text-sm text-gray-500">${escHtml(task.title)} at ${escHtml(task.properties?.name || '')}</p>
      <div>
        <label class="form-label">Notes</label>
        <textarea name="notes" class="form-input" rows="4" placeholder="Add notes, flag issues, or leave instructions">${escHtml(task.notes || '')}</textarea>
      </div>
      <button type="submit" class="w-full bg-ocean-600 hover:bg-ocean-700 text-white font-semibold py-2.5 rounded-lg transition">
        Save Notes
      </button>
    </form>
  `;

  openModal('Task Notes', html);

  document.getElementById('notes-form').addEventListener('submit', async e => {
    e.preventDefault();
    const notes = new FormData(e.target).get('notes') || null;
    if (DEMO_MODE) {
      demoDb.updateTask(taskId, { notes });
    } else {
      const { error } = await supabase.from('tasks').update({ notes }).eq('id', taskId);
      if (error) { showToast('Error saving notes'); return; }
    }
    showToast('Notes saved');
    closeModal();
    await loadTasks();
  });
}
