// ============================================================
// Tasks Module
// ============================================================

import supabase, { DEMO_MODE } from './supabase.js';
import { demoDb } from './demo.js';
import { openModal, closeModal, showToast, escHtml, formatDate, taskTypeEmoji, getCurrentUser } from './app.js';
import { loadTurnovers } from './turnovers.js';

let tasks = [];
let teamMembers = [];
let currentFilter = 'all';
let initialized = false;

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
}

function renderTaskCard(t) {
  const statusColors = {
    pending: 'border-l-gray-300',
    in_progress: 'border-l-amber-400',
    done: 'border-l-green-500',
    issue: 'border-l-red-500',
    skipped: 'border-l-gray-200',
  };

  return `
    <div class="bg-white rounded-lg border border-gray-200 border-l-4 ${statusColors[t.status] || ''} p-4">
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
        </div>
      </div>
    </div>
  `;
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
