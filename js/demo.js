// ============================================================
// Demo Mode - Local data for previewing without Supabase
// ============================================================

const uid = () => crypto.randomUUID();

const DEMO_USER = { id: 'demo-user', email: 'demo@turnoverhq.com' };

// Sample Naples properties
const propIds = [uid(), uid(), uid()];
let properties = [
  { id: propIds[0], user_id: DEMO_USER.id, name: 'Gulf Shore Condo #204', address: '4001 Gulf Shore Blvd N', city: 'Naples', state: 'FL', zip: '34103', neighborhood: 'Vanderbilt Beach', beds: 2, baths: 2, nightly_rate: 375, property_type: 'condo', pool_type: 'community', lock_type: 'smart_lock', hoa_rules: 'No check-ins after 10pm. Pool hours 8am-10pm. Quiet hours after 11pm.', special_notes: 'Unit faces Gulf. Parking spot #204.', ical_url: null, active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: propIds[1], user_id: DEMO_USER.id, name: 'Naples Park Bungalow', address: '587 99th Ave N', city: 'Naples', state: 'FL', zip: '34108', neighborhood: 'Naples Park', beds: 3, baths: 2, nightly_rate: 280, property_type: 'house', pool_type: 'private', lock_type: 'lockbox', hoa_rules: null, special_notes: 'Pool cage needs monthly inspection. Lockbox code: last 4 of guest phone.', ical_url: null, active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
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
      // Auto-update turnover status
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
};
