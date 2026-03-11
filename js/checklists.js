// ============================================================
// Checklists Module - Templates + Task Checklists
// ============================================================

import supabase, { DEMO_MODE } from './supabase.js';
import { demoDb } from './demo.js';
import { openModal, closeModal, showToast, escHtml, getCurrentUser } from './app.js';
import { getPropertyOptions } from './properties.js';

let templates = [];
let initialized = false;

export function initChecklists() {
  if (initialized) return;
  initialized = true;
  document.getElementById('btn-add-template')?.addEventListener('click', () => showTemplateForm());
}

// ---- Templates ----

export async function loadTemplates() {
  if (DEMO_MODE) {
    templates = demoDb.getTemplates();
  } else {
    const { data, error } = await supabase
      .from('checklist_templates')
      .select('*, checklist_template_items(*), properties(name)')
      .order('task_type')
      .order('sort_order');
    if (error) { console.error('Load templates error:', error); return; }
    templates = data || [];
  }
  renderTemplates();
}

export function getTemplates() { return templates; }

function renderTemplates() {
  const container = document.getElementById('templates-list');
  if (!container) return;

  if (templates.length === 0) {
    container.innerHTML = `
      <div class="text-center py-8">
        <p class="text-gray-400 mb-3">No checklist templates yet.</p>
        <p class="text-sm text-gray-500">Create templates to auto-populate checklists when tasks are created.</p>
      </div>`;
    return;
  }

  const taskTypeLabels = { clean: 'Cleaning', inspect: 'Inspection', pool: 'Pool Service', restock: 'Restocking', prep: 'Guest Prep', maintenance: 'Maintenance', other: 'Other' };
  const taskTypeColors = { clean: 'blue', inspect: 'amber', pool: 'cyan', restock: 'purple', prep: 'green', maintenance: 'red', other: 'gray' };

  container.innerHTML = templates.map(t => {
    const items = (t.checklist_template_items || []).sort((a, b) => a.sort_order - b.sort_order);
    const color = taskTypeColors[t.task_type] || 'gray';
    return `
    <div class="bg-white rounded-xl border border-gray-200 p-5 property-card">
      <div class="flex items-start justify-between mb-3">
        <div>
          <div class="flex items-center gap-2">
            <span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-${color}-100 text-${color}-700">${taskTypeLabels[t.task_type] || t.task_type}</span>
            <h4 class="font-semibold text-gray-900">${escHtml(t.title)}</h4>
          </div>
          <p class="text-xs text-gray-500 mt-1">${t.properties?.name ? escHtml(t.properties.name) : 'All properties (default)'}</p>
        </div>
        <div class="flex gap-1">
          <button class="edit-template p-1.5 text-gray-400 hover:text-ocean-600 rounded-lg hover:bg-ocean-50 transition" data-id="${t.id}">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
          </button>
          <button class="delete-template p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition" data-id="${t.id}">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
          </button>
        </div>
      </div>
      <div class="space-y-1">
        ${items.map(item => `
          <div class="flex items-center gap-2 text-sm text-gray-600">
            <svg class="w-3.5 h-3.5 text-gray-300 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3" stroke-width="2"/></svg>
            ${escHtml(item.label)}
            ${item.photo_required ? '<span class="text-xs text-ocean-500">📷</span>' : ''}
          </div>
        `).join('')}
        ${items.length === 0 ? '<p class="text-gray-400 text-xs italic">No items yet</p>' : ''}
      </div>
      <div class="mt-2 text-xs text-gray-400">${items.length} item${items.length !== 1 ? 's' : ''}${items.filter(i => i.photo_required).length > 0 ? ` · ${items.filter(i => i.photo_required).length} require photos` : ''}</div>
    </div>
  `}).join('');

  container.querySelectorAll('.edit-template').forEach(btn => {
    btn.addEventListener('click', () => {
      const tmpl = templates.find(t => t.id === btn.dataset.id);
      if (tmpl) showTemplateForm(tmpl);
    });
  });

  container.querySelectorAll('.delete-template').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (!confirm('Delete this checklist template?')) return;
      if (DEMO_MODE) {
        demoDb.deleteTemplate(btn.dataset.id);
      } else {
        await supabase.from('checklist_templates').delete().eq('id', btn.dataset.id);
      }
      showToast('Template deleted');
      await loadTemplates();
    });
  });
}

function showTemplateForm(existing = null) {
  const isEdit = !!existing;
  const t = existing || {};
  const items = (t.checklist_template_items || []).sort((a, b) => a.sort_order - b.sort_order);
  const props = getPropertyOptions();

  const html = `
    <form id="template-form" class="space-y-4">
      <div>
        <label class="form-label">Template Name *</label>
        <input name="title" class="form-input" value="${escHtml(t.title || '')}" placeholder="e.g. Deep Clean Checklist" required>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="form-label">Task Type *</label>
          <select name="task_type" class="form-select" required>
            <option value="clean" ${t.task_type === 'clean' ? 'selected' : ''}>Cleaning</option>
            <option value="inspect" ${t.task_type === 'inspect' ? 'selected' : ''}>Inspection</option>
            <option value="pool" ${t.task_type === 'pool' ? 'selected' : ''}>Pool Service</option>
            <option value="restock" ${t.task_type === 'restock' ? 'selected' : ''}>Restocking</option>
            <option value="prep" ${t.task_type === 'prep' ? 'selected' : ''}>Guest Prep</option>
            <option value="maintenance" ${t.task_type === 'maintenance' ? 'selected' : ''}>Maintenance</option>
          </select>
        </div>
        <div>
          <label class="form-label">Property</label>
          <select name="property_id" class="form-select">
            <option value="">All properties (default)</option>
            ${props.map(p => `<option value="${p.id}" ${t.property_id === p.id ? 'selected' : ''}>${escHtml(p.name)}</option>`).join('')}
          </select>
        </div>
      </div>

      <div>
        <label class="form-label">Checklist Items</label>
        <div id="checklist-items-editor" class="space-y-2">
          ${items.map((item, i) => checklistItemRow(i, item.label, item.photo_required)).join('')}
        </div>
        <button type="button" id="btn-add-item" class="mt-2 text-sm text-ocean-600 hover:text-ocean-700 font-medium flex items-center gap-1">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
          Add item
        </button>
      </div>

      <button type="submit" class="w-full bg-ocean-600 hover:bg-ocean-700 text-white font-semibold py-2.5 rounded-lg transition">
        ${isEdit ? 'Update Template' : 'Create Template'}
      </button>
    </form>
  `;

  openModal(isEdit ? 'Edit Checklist Template' : 'New Checklist Template', html);

  // If no items yet, add a blank one
  if (items.length === 0) addItemRow();

  document.getElementById('btn-add-item').addEventListener('click', addItemRow);

  // Delete item buttons
  document.getElementById('checklist-items-editor').addEventListener('click', e => {
    const deleteBtn = e.target.closest('.delete-item-btn');
    if (deleteBtn) {
      deleteBtn.closest('.checklist-item-row').remove();
    }
  });

  document.getElementById('template-form').addEventListener('submit', async e => {
    e.preventDefault();
    const form = new FormData(e.target);

    // Gather items from the editor
    const itemRows = document.querySelectorAll('.checklist-item-row');
    const itemsData = [];
    itemRows.forEach((row, i) => {
      const label = row.querySelector('.item-label').value.trim();
      const photoReq = row.querySelector('.item-photo').checked;
      if (label) itemsData.push({ label, photo_required: photoReq, sort_order: i });
    });

    const record = {
      title: form.get('title'),
      task_type: form.get('task_type'),
      property_id: form.get('property_id') || null,
    };

    if (DEMO_MODE) {
      if (isEdit) {
        demoDb.updateTemplate(existing.id, record, itemsData);
      } else {
        record.user_id = getCurrentUser().id;
        demoDb.insertTemplate(record, itemsData);
      }
    } else {
      if (isEdit) {
        await supabase.from('checklist_templates').update(record).eq('id', existing.id);
        // Delete old items and re-insert
        await supabase.from('checklist_template_items').delete().eq('template_id', existing.id);
        if (itemsData.length > 0) {
          await supabase.from('checklist_template_items').insert(
            itemsData.map(item => ({ template_id: existing.id, ...item }))
          );
        }
      } else {
        record.user_id = getCurrentUser().id;
        const { data: newTmpl, error } = await supabase.from('checklist_templates').insert(record).select().single();
        if (error) { showToast('Error: ' + error.message); return; }
        if (itemsData.length > 0) {
          await supabase.from('checklist_template_items').insert(
            itemsData.map(item => ({ template_id: newTmpl.id, ...item }))
          );
        }
      }
    }

    showToast(isEdit ? 'Template updated' : 'Template created');
    closeModal();
    await loadTemplates();
  });
}

function checklistItemRow(index, label = '', photoRequired = false) {
  return `
    <div class="checklist-item-row flex items-center gap-2">
      <svg class="w-4 h-4 text-gray-300 flex-shrink-0 cursor-grab" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 8h16M4 16h16"/></svg>
      <input type="text" class="item-label form-input flex-1" value="${escHtml(label)}" placeholder="Checklist item...">
      <label class="flex items-center gap-1 text-xs text-gray-500 whitespace-nowrap cursor-pointer" title="Require photo">
        <input type="checkbox" class="item-photo rounded" ${photoRequired ? 'checked' : ''}> 📷
      </label>
      <button type="button" class="delete-item-btn p-1 text-gray-300 hover:text-red-500 transition">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
      </button>
    </div>`;
}

function addItemRow() {
  const container = document.getElementById('checklist-items-editor');
  const count = container.querySelectorAll('.checklist-item-row').length;
  container.insertAdjacentHTML('beforeend', checklistItemRow(count));
  // Focus the new input
  const inputs = container.querySelectorAll('.item-label');
  inputs[inputs.length - 1]?.focus();
}

// ---- Task Checklist Items (for inline task view) ----

export async function getTaskChecklistItems(taskId) {
  if (DEMO_MODE) {
    return demoDb.getTaskChecklistItems(taskId);
  }
  const { data } = await supabase
    .from('task_checklist_items')
    .select('*')
    .eq('task_id', taskId)
    .order('sort_order');
  return data || [];
}

export async function toggleChecklistItem(itemId, checked) {
  const updates = { checked, checked_at: checked ? new Date().toISOString() : null };
  if (DEMO_MODE) {
    demoDb.updateChecklistItem(itemId, updates);
  } else {
    await supabase.from('task_checklist_items').update(updates).eq('id', itemId);
  }
}

// ---- Task Photos ----

export async function getTaskPhotos(taskId) {
  if (DEMO_MODE) {
    return demoDb.getTaskPhotos(taskId);
  }
  const { data } = await supabase
    .from('task_photos')
    .select('*')
    .eq('task_id', taskId)
    .order('uploaded_at');
  return data || [];
}

export async function uploadTaskPhoto(taskId, file, caption = '') {
  const user = getCurrentUser();
  const fileName = `${user.id}/${taskId}/${Date.now()}-${file.name}`;

  if (DEMO_MODE) {
    // Create a local object URL for demo
    const url = URL.createObjectURL(file);
    demoDb.insertTaskPhoto({
      user_id: user.id,
      task_id: taskId,
      storage_path: url,
      caption,
    });
    return url;
  }

  const { error: uploadError } = await supabase.storage
    .from('task-photos')
    .upload(fileName, file);

  if (uploadError) { showToast('Upload error: ' + uploadError.message); return null; }

  const { data: { publicUrl } } = supabase.storage
    .from('task-photos')
    .getPublicUrl(fileName);

  await supabase.from('task_photos').insert({
    user_id: user.id,
    task_id: taskId,
    storage_path: fileName,
    caption,
  });

  return publicUrl;
}

export async function deleteTaskPhoto(photoId, storagePath) {
  if (DEMO_MODE) {
    demoDb.deleteTaskPhoto(photoId);
    return;
  }
  await supabase.storage.from('task-photos').remove([storagePath]);
  await supabase.from('task_photos').delete().eq('id', photoId);
}

export function getPhotoUrl(storagePath) {
  if (DEMO_MODE) return storagePath; // Already a blob URL in demo
  const { data: { publicUrl } } = supabase.storage
    .from('task-photos')
    .getPublicUrl(storagePath);
  return publicUrl;
}
