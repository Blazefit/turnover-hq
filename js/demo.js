// ============================================================
// Demo Mode - Local data for previewing without Supabase
// ============================================================

const uid = () => crypto.randomUUID();

const DEMO_USER = { id: 'demo-user', email: 'demo@turnoverhq.com' };

// Sample Naples properties
const propIds = [uid(), uid(), uid()];
let properties = [
  { id: propIds[0], user_id: DEMO_USER.id, name: 'Gulf Shore Condo #204', address: '4001 Gulf Shore Blvd N', city: 'Naples', state: 'FL', zip: '34103', neighborhood: 'Vanderbilt Beach', beds: 2, baths: 2, nightly_rate: 375, property_type: 'condo', pool_type: 'community', lock_type: 'smart_lock', hoa_rules: 'No check-ins after 10pm. Pool hours 8am-10pm. Quiet hours after 11pm.', special_notes: 'Unit faces Gulf. Parking spot #204.', ical_url: 'https://www.airbnb.com/calendar/ical/demo-gulf-shore.ics', active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: propIds[1], user_id: DEMO_USER.id, name: 'Naples Park Bungalow', address: '587 99th Ave N', city: 'Naples', state: 'FL', zip: '34108', neighborhood: 'Naples Park', beds: 3, baths: 2, nightly_rate: 280, property_type: 'house', pool_type: 'private', lock_type: 'lockbox', hoa_rules: null, special_notes: 'Pool cage needs monthly inspection. Lockbox code: last 4 of guest phone.', ical_url: 'https://www.vrbo.com/calendar/ical/demo-naples-park.ics', active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: propIds[2], user_id: DEMO_USER.id, name: 'Marco Island Villa', address: '1241 Winterberry Dr', city: 'Marco Island', state: 'FL', zip: '34145', neighborhood: 'Marco Island', beds: 4, baths: 3.5, nightly_rate: 520, property_type: 'villa', pool_type: 'private', lock_type: 'smart_lock', hoa_rules: 'Max 8 guests. No events/parties. Garbage pickup Tue & Fri.', special_notes: 'Boat dock available. Pool heater instructions in kitchen drawer.', ical_url: null, active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
];

// Team members
const teamIds = [uid(), uid(), uid(), uid()];
let teamMembers = [
  { id: teamIds[0], user_id: DEMO_USER.id, name: 'Maria Santos', phone: '(239) 555-0147', email: 'maria@cleanteam.com', role: 'cleaner', notes: 'Reliable. Handles beachfront condos. Bilingual.', active: true, created_at: new Date().toISOString() },
  { id: teamIds[1], user_id: DEMO_USER.id, name: 'Tom Richards', phone: '(239) 555-0293', email: null, role: 'pool_tech', notes: 'Licensed CPO. Does salt and chlorine systems.', active: true, created_at: new Date().toISOString() },
  { id: teamIds[2], user_id: DEMO_USER.id, name: 'Jake Miller', phone: '(239) 555-0381', email: 'jake@handynaples.com', role: 'handyman', notes: 'AC, plumbing, general repairs. $75/hr.', active: true, created_at: new Date().toISOString() },
  { id: teamIds[3], user_id: DEMO_USER.id, name: 'Ana Lopez', phone: '(239) 555-0422', email: 'ana@cleanteam.com', role: 'cleaner', notes: 'Works with Maria. Specializes in deep cleans.', active: true, created_at: new Date().toISOString() },
];

// Turnovers
const today = new Date().toISOString().split('T')[0];
const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
const dayAfter = new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0];
const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];

const turnoverIds = [uid(), uid(), uid()];
let turnovers = [
  { id: turnoverIds[0], user_id: DEMO_USER.id, property_id: propIds[0], checkout_date: today, checkin_date: tomorrow, guest_name_out: 'Johnson Family', guest_name_in: 'Sarah Chen', status: 'in_progress', notes: 'Late checkout approved - 1pm', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: turnoverIds[1], user_id: DEMO_USER.id, property_id: propIds[1], checkout_date: tomorrow, checkin_date: dayAfter, guest_name_out: 'Mike Davis', guest_name_in: 'The Petersons', status: 'upcoming', notes: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: turnoverIds[2], user_id: DEMO_USER.id, property_id: propIds[2], checkout_date: nextWeek, checkin_date: null, guest_name_out: 'Williams Party', guest_name_in: null, status: 'upcoming', notes: 'Large group - expect extra cleaning time', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
];

// Tasks for turnovers
let tasks = [
  // Turnover 1 (today - in progress)
  { id: uid(), user_id: DEMO_USER.id, turnover_id: turnoverIds[0], property_id: propIds[0], task_type: 'clean', title: 'Deep Clean', assigned_to: teamIds[0], status: 'done', sort_order: 1, due_date: today, due_time: null, completed_at: new Date().toISOString(), notes: 'All done. Left extra towels.', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: uid(), user_id: DEMO_USER.id, turnover_id: turnoverIds[0], property_id: propIds[0], task_type: 'inspect', title: 'Quality Inspection', assigned_to: null, status: 'in_progress', sort_order: 2, due_date: today, due_time: null, completed_at: null, notes: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: uid(), user_id: DEMO_USER.id, turnover_id: turnoverIds[0], property_id: propIds[0], task_type: 'restock', title: 'Supply Restock', assigned_to: teamIds[3], status: 'pending', sort_order: 4, due_date: today, due_time: null, completed_at: null, notes: 'Need more K-cups and dish soap', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: uid(), user_id: DEMO_USER.id, turnover_id: turnoverIds[0], property_id: propIds[0], task_type: 'prep', title: 'Guest Prep', assigned_to: null, status: 'pending', sort_order: 5, due_date: today, due_time: null, completed_at: null, notes: 'Set AC to 74. Update smart lock code.', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  // Turnover 2 (tomorrow)
  { id: uid(), user_id: DEMO_USER.id, turnover_id: turnoverIds[1], property_id: propIds[1], task_type: 'clean', title: 'Deep Clean', assigned_to: teamIds[0], status: 'pending', sort_order: 1, due_date: tomorrow, due_time: null, completed_at: null, notes: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: uid(), user_id: DEMO_USER.id, turnover_id: turnoverIds[1], property_id: propIds[1], task_type: 'inspect', title: 'Quality Inspection', assigned_to: null, status: 'pending', sort_order: 2, due_date: tomorrow, due_time: null, completed_at: null, notes: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: uid(), user_id: DEMO_USER.id, turnover_id: turnoverIds[1], property_id: propIds[1], task_type: 'pool', title: 'Pool Service', assigned_to: teamIds[1], status: 'pending', sort_order: 3, due_date: tomorrow, due_time: null, completed_at: null, notes: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: uid(), user_id: DEMO_USER.id, turnover_id: turnoverIds[1], property_id: propIds[1], task_type: 'restock', title: 'Supply Restock', assigned_to: teamIds[3], status: 'pending', sort_order: 4, due_date: tomorrow, due_time: null, completed_at: null, notes: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: uid(), user_id: DEMO_USER.id, turnover_id: turnoverIds[1], property_id: propIds[1], task_type: 'prep', title: 'Guest Prep', assigned_to: null, status: 'pending', sort_order: 5, due_date: tomorrow, due_time: null, completed_at: null, notes: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  // Turnover 3 (next week)
  { id: uid(), user_id: DEMO_USER.id, turnover_id: turnoverIds[2], property_id: propIds[2], task_type: 'clean', title: 'Deep Clean', assigned_to: null, status: 'pending', sort_order: 1, due_date: nextWeek, due_time: null, completed_at: null, notes: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: uid(), user_id: DEMO_USER.id, turnover_id: turnoverIds[2], property_id: propIds[2], task_type: 'inspect', title: 'Quality Inspection', assigned_to: null, status: 'pending', sort_order: 2, due_date: nextWeek, due_time: null, completed_at: null, notes: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: uid(), user_id: DEMO_USER.id, turnover_id: turnoverIds[2], property_id: propIds[2], task_type: 'pool', title: 'Pool Service', assigned_to: teamIds[1], status: 'pending', sort_order: 3, due_date: nextWeek, due_time: null, completed_at: null, notes: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: uid(), user_id: DEMO_USER.id, turnover_id: turnoverIds[2], property_id: propIds[2], task_type: 'restock', title: 'Supply Restock', assigned_to: null, status: 'pending', sort_order: 4, due_date: nextWeek, due_time: null, completed_at: null, notes: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: uid(), user_id: DEMO_USER.id, turnover_id: turnoverIds[2], property_id: propIds[2], task_type: 'prep', title: 'Guest Prep', assigned_to: null, status: 'pending', sort_order: 5, due_date: nextWeek, due_time: null, completed_at: null, notes: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
];

// Enrich with joined data
function enrichTurnovers(list) {
  return list.map(t => ({
    ...t,
    properties: properties.find(p => p.id === t.property_id) ? { name: properties.find(p => p.id === t.property_id).name } : null,
  }));
}

function enrichTasks(list) {
  return list.map(t => ({
    ...t,
    properties: properties.find(p => p.id === t.property_id) ? { name: properties.find(p => p.id === t.property_id).name } : null,
    team_members: teamMembers.find(m => m.id === t.assigned_to) ? { name: teamMembers.find(m => m.id === t.assigned_to).name } : null,
    turnovers: turnovers.find(tv => tv.id === t.turnover_id) || null,
  }));
}

// ---- Demo "database" API mimicking Supabase query builder ----
export const demoDb = {
  getUser: () => DEMO_USER,

  // Properties
  getProperties: () => [...properties].sort((a, b) => a.name.localeCompare(b.name)),
  insertProperty: (record) => { record.id = uid(); record.created_at = new Date().toISOString(); record.updated_at = new Date().toISOString(); record.active = true; properties.push(record); return record; },
  updateProperty: (id, updates) => { const i = properties.findIndex(p => p.id === id); if (i >= 0) Object.assign(properties[i], updates, { updated_at: new Date().toISOString() }); },
  deleteProperty: (id) => { properties = properties.filter(p => p.id !== id); turnovers = turnovers.filter(t => t.property_id !== id); tasks = tasks.filter(t => t.property_id !== id); },

  // Team
  getTeamMembers: () => [...teamMembers].sort((a, b) => a.name.localeCompare(b.name)),
  getActiveTeamMembers: () => teamMembers.filter(m => m.active).sort((a, b) => a.name.localeCompare(b.name)),
  insertTeamMember: (record) => { record.id = uid(); record.created_at = new Date().toISOString(); record.active = true; teamMembers.push(record); return record; },
  updateTeamMember: (id, updates) => { const i = teamMembers.findIndex(m => m.id === id); if (i >= 0) Object.assign(teamMembers[i], updates); },
  deleteTeamMember: (id) => { teamMembers = teamMembers.filter(m => m.id !== id); tasks.forEach(t => { if (t.assigned_to === id) t.assigned_to = null; }); },

  // Turnovers
  getTurnovers: () => enrichTurnovers([...turnovers]).sort((a, b) => a.checkout_date.localeCompare(b.checkout_date)),
  insertTurnover: (record) => {
    record.id = uid();
    record.created_at = new Date().toISOString();
    record.updated_at = new Date().toISOString();
    turnovers.push(record);
    // Auto-generate tasks
    const prop = properties.find(p => p.id === record.property_id);
    const taskTypes = [
      { type: 'clean', title: 'Deep Clean', order: 1 },
      { type: 'inspect', title: 'Quality Inspection', order: 2 },
      ...(prop && prop.pool_type && prop.pool_type !== 'none' ? [{ type: 'pool', title: 'Pool Service', order: 3 }] : []),
      { type: 'restock', title: 'Supply Restock', order: 4 },
      { type: 'prep', title: 'Guest Prep', order: 5 },
    ];
    taskTypes.forEach(tt => {
      tasks.push({ id: uid(), user_id: record.user_id, turnover_id: record.id, property_id: record.property_id, task_type: tt.type, title: tt.title, assigned_to: null, status: 'pending', sort_order: tt.order, due_date: record.checkout_date, due_time: null, completed_at: null, notes: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() });
    });
    return record;
  },
  deleteTurnover: (id) => { turnovers = turnovers.filter(t => t.id !== id); tasks = tasks.filter(t => t.turnover_id !== id); },

  // Tasks
  getTasks: () => enrichTasks([...tasks]).sort((a, b) => (a.due_date || 'z').localeCompare(b.due_date || 'z') || a.sort_order - b.sort_order),
  updateTask: (id, updates) => {
    const i = tasks.findIndex(t => t.id === id);
    if (i >= 0) {
      Object.assign(tasks[i], updates, { updated_at: new Date().toISOString() });
      const task = tasks[i];
      const turnoverTasks = tasks.filter(t => t.turnover_id === task.turnover_id);
      const doneCount = turnoverTasks.filter(t => t.status === 'done' || t.status === 'skipped').length;
      const issueCount = turnoverTasks.filter(t => t.status === 'issue').length;
      const turnover = turnovers.find(t => t.id === task.turnover_id);
      if (turnover) {
        if (issueCount > 0) turnover.status = 'issue';
        else if (doneCount === turnoverTasks.length) turnover.status = 'completed';
        else if (doneCount > 0) turnover.status = 'in_progress';
      }
    }
  },

  // Checklist Templates
  getTemplates: () => [...checklistTemplates].map(t => ({
    ...t,
    checklist_template_items: templateItems.filter(i => i.template_id === t.id).sort((a, b) => a.sort_order - b.sort_order),
    properties: properties.find(p => p.id === t.property_id) ? { name: properties.find(p => p.id === t.property_id).name } : null,
  })),
  insertTemplate: (record, items) => {
    record.id = uid(); record.created_at = new Date().toISOString();
    checklistTemplates.push(record);
    items.forEach(item => { templateItems.push({ id: uid(), template_id: record.id, ...item }); });
    return record;
  },
  updateTemplate: (id, updates, items) => {
    const i = checklistTemplates.findIndex(t => t.id === id);
    if (i >= 0) Object.assign(checklistTemplates[i], updates);
    templateItems = templateItems.filter(ti => ti.template_id !== id);
    items.forEach(item => { templateItems.push({ id: uid(), template_id: id, ...item }); });
  },
  deleteTemplate: (id) => { checklistTemplates = checklistTemplates.filter(t => t.id !== id); templateItems = templateItems.filter(ti => ti.template_id !== id); },

  // Task Checklist Items
  getTaskChecklistItems: (taskId) => taskChecklistItems.filter(i => i.task_id === taskId).sort((a, b) => a.sort_order - b.sort_order),
  updateChecklistItem: (id, updates) => { const i = taskChecklistItems.findIndex(ci => ci.id === id); if (i >= 0) Object.assign(taskChecklistItems[i], updates); },

  // iCal Sync
  getDemoIcal: (propertyId) => demoIcalFeeds[propertyId] || null,

  // Task Photos
  getTaskPhotos: (taskId) => taskPhotos.filter(p => p.task_id === taskId).sort((a, b) => a.uploaded_at.localeCompare(b.uploaded_at)),
  insertTaskPhoto: (record) => { record.id = uid(); record.uploaded_at = new Date().toISOString(); record.approved = false; taskPhotos.push(record); return record; },
  deleteTaskPhoto: (id) => { taskPhotos = taskPhotos.filter(p => p.id !== id); },
};

// Demo checklist data
let checklistTemplates = [
  { id: uid(), user_id: DEMO_USER.id, property_id: null, task_type: 'clean', title: 'Standard Deep Clean', sort_order: 0, created_at: new Date().toISOString() },
  { id: uid(), user_id: DEMO_USER.id, property_id: null, task_type: 'inspect', title: 'Quality Check', sort_order: 0, created_at: new Date().toISOString() },
  { id: uid(), user_id: DEMO_USER.id, property_id: null, task_type: 'pool', title: 'Pool Service Check', sort_order: 0, created_at: new Date().toISOString() },
];

let templateItems = [
  // Clean template items
  { id: uid(), template_id: checklistTemplates[0].id, label: 'Strip all beds and remake with fresh linens', sort_order: 0, photo_required: false },
  { id: uid(), template_id: checklistTemplates[0].id, label: 'Clean all bathrooms (toilets, showers, sinks, mirrors)', sort_order: 1, photo_required: true },
  { id: uid(), template_id: checklistTemplates[0].id, label: 'Vacuum all floors and mop tile/hardwood', sort_order: 2, photo_required: false },
  { id: uid(), template_id: checklistTemplates[0].id, label: 'Wipe all kitchen surfaces and appliances', sort_order: 3, photo_required: true },
  { id: uid(), template_id: checklistTemplates[0].id, label: 'Empty all trash cans and replace liners', sort_order: 4, photo_required: false },
  { id: uid(), template_id: checklistTemplates[0].id, label: 'Clean sliding glass doors and windows', sort_order: 5, photo_required: false },
  { id: uid(), template_id: checklistTemplates[0].id, label: 'Wipe patio/lanai furniture', sort_order: 6, photo_required: true },
  // Inspect template items
  { id: uid(), template_id: checklistTemplates[1].id, label: 'Check all lights and replace burned bulbs', sort_order: 0, photo_required: false },
  { id: uid(), template_id: checklistTemplates[1].id, label: 'Test smoke detectors and CO alarms', sort_order: 1, photo_required: false },
  { id: uid(), template_id: checklistTemplates[1].id, label: 'Check AC filter and thermostat setting', sort_order: 2, photo_required: true },
  { id: uid(), template_id: checklistTemplates[1].id, label: 'Inspect for any damage or maintenance needs', sort_order: 3, photo_required: true },
  { id: uid(), template_id: checklistTemplates[1].id, label: 'Verify fire extinguisher accessible and in date', sort_order: 4, photo_required: false },
  // Pool template items
  { id: uid(), template_id: checklistTemplates[2].id, label: 'Test water chemistry (pH, chlorine, alkalinity)', sort_order: 0, photo_required: true },
  { id: uid(), template_id: checklistTemplates[2].id, label: 'Skim surface and vacuum pool floor', sort_order: 1, photo_required: false },
  { id: uid(), template_id: checklistTemplates[2].id, label: 'Clean skimmer baskets and pump basket', sort_order: 2, photo_required: false },
  { id: uid(), template_id: checklistTemplates[2].id, label: 'Check pool equipment and heater', sort_order: 3, photo_required: false },
  { id: uid(), template_id: checklistTemplates[2].id, label: 'Adjust chemicals as needed', sort_order: 4, photo_required: true },
];

// Demo iCal data - simulates Airbnb calendar feeds
const demoIcalFeeds = {};

// Generate demo iCal for the first property (Gulf Shore Condo)
(function buildDemoIcal() {
  const futureDate = (daysFromNow) => {
    const d = new Date(Date.now() + daysFromNow * 86400000);
    return d.toISOString().split('T')[0].replace(/-/g, '');
  };

  // Property 0: Gulf Shore Condo - has some future bookings
  demoIcalFeeds[propIds[0]] = `BEGIN:VCALENDAR
PRODID:-//Airbnb Inc//Hosting Calendar 1.0//EN
VERSION:2.0
BEGIN:VEVENT
DTSTART;VALUE=DATE:${futureDate(3)}
DTEND;VALUE=DATE:${futureDate(7)}
SUMMARY:Reserved - Emily Watson
UID:demo-booking-1@airbnb.com
END:VEVENT
BEGIN:VEVENT
DTSTART;VALUE=DATE:${futureDate(8)}
DTEND;VALUE=DATE:${futureDate(12)}
SUMMARY:Reserved - Marcus Johnson
UID:demo-booking-2@airbnb.com
END:VEVENT
BEGIN:VEVENT
DTSTART;VALUE=DATE:${futureDate(15)}
DTEND;VALUE=DATE:${futureDate(20)}
SUMMARY:Reserved - The Rodriguez Family
UID:demo-booking-3@airbnb.com
END:VEVENT
END:VCALENDAR`;

  // Property 1: Naples Park Bungalow
  demoIcalFeeds[propIds[1]] = `BEGIN:VCALENDAR
PRODID:-//Vrbo//Hosting Calendar 1.0//EN
VERSION:2.0
BEGIN:VEVENT
DTSTART;VALUE=DATE:${futureDate(5)}
DTEND;VALUE=DATE:${futureDate(10)}
SUMMARY:Booked - Sarah Kim
UID:demo-booking-4@vrbo.com
END:VEVENT
BEGIN:VEVENT
DTSTART;VALUE=DATE:${futureDate(11)}
DTEND;VALUE=DATE:${futureDate(14)}
SUMMARY:Booked - David Chen
UID:demo-booking-5@vrbo.com
END:VEVENT
END:VCALENDAR`;
})();

let taskChecklistItems = [];
let taskPhotos = [];

// Auto-populate task checklist items from templates for demo tasks
(function populateDemoChecklists() {
  for (const task of tasks) {
    // Find matching template: property-specific first, then global (null property_id)
    let template = checklistTemplates.find(t => t.task_type === task.task_type && t.property_id === task.property_id);
    if (!template) template = checklistTemplates.find(t => t.task_type === task.task_type && !t.property_id);
    if (!template) continue;

    const items = templateItems.filter(i => i.template_id === template.id).sort((a, b) => a.sort_order - b.sort_order);
    items.forEach(item => {
      // For the first turnover's "done" clean task, mark some items as checked
      const isDoneTask = task.status === 'done';
      const checked = isDoneTask;
      taskChecklistItems.push({
        id: uid(),
        task_id: task.id,
        label: item.label,
        sort_order: item.sort_order,
        photo_required: item.photo_required,
        checked,
        checked_at: checked ? new Date().toISOString() : null,
      });
    });
  }
})();
