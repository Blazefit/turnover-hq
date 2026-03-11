// ============================================================
// iCal Sync Module - Import turnovers from Airbnb/Vrbo feeds
// ============================================================

import supabase, { DEMO_MODE } from './supabase.js';
import { demoDb } from './demo.js';
import { showToast, getCurrentUser } from './app.js';
import { loadTurnovers } from './turnovers.js';
import { loadTasks } from './tasks.js';

// CORS proxy for fetching iCal feeds from the browser
const CORS_PROXY = 'https://corsproxy.io/?';

// ---- iCal Parser ----

function parseIcal(icalText) {
  const events = [];
  const lines = icalText.replace(/\r\n /g, '').replace(/\r/g, '').split('\n');

  let inEvent = false;
  let event = {};

  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') {
      inEvent = true;
      event = {};
    } else if (line === 'END:VEVENT') {
      inEvent = false;
      if (event.dtstart) events.push(event);
    } else if (inEvent) {
      const colonIdx = line.indexOf(':');
      if (colonIdx === -1) continue;
      const key = line.substring(0, colonIdx).split(';')[0].toUpperCase();
      const value = line.substring(colonIdx + 1).trim();

      switch (key) {
        case 'DTSTART': event.dtstart = parseIcalDate(value); break;
        case 'DTEND': event.dtend = parseIcalDate(value); break;
        case 'SUMMARY': event.summary = value; break;
        case 'DESCRIPTION': event.description = value; break;
        case 'UID': event.uid = value; break;
      }
    }
  }

  return events;
}

function parseIcalDate(value) {
  // Handles: 20260315, 20260315T140000, 20260315T140000Z
  const clean = value.replace(/[^0-9T]/g, '');
  if (clean.length >= 8) {
    return `${clean.substring(0, 4)}-${clean.substring(4, 6)}-${clean.substring(6, 8)}`;
  }
  return null;
}

// ---- Turnover Generation ----
// Airbnb/Vrbo iCal events represent booked periods.
// A "turnover" is the gap between consecutive bookings.
// DTSTART = guest check-in, DTEND = guest check-out.

function generateTurnoversFromEvents(events, propertyId) {
  // Filter out blocked/unavailable dates (Airbnb marks these as "Not available" or "Airbnb (Not available)")
  const bookings = events
    .filter(e => {
      const summary = (e.summary || '').toLowerCase();
      return !summary.includes('not available') && !summary.includes('blocked');
    })
    .sort((a, b) => (a.dtstart || '').localeCompare(b.dtstart || ''));

  const turnovers = [];

  for (let i = 0; i < bookings.length; i++) {
    const current = bookings[i];
    const next = bookings[i + 1];

    // The turnover date is when the current guest checks out
    const checkoutDate = current.dtend;
    if (!checkoutDate) continue;

    // The check-in date is when the next guest arrives (if there is one)
    const checkinDate = next ? next.dtstart : null;

    // Guest name extraction
    const guestOut = extractGuestName(current.summary);
    const guestIn = next ? extractGuestName(next.summary) : null;

    // Only create turnover if checkout is today or in the future
    // (skip historical turnovers more than 7 days old)
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0];
    if (checkoutDate < weekAgo) continue;

    turnovers.push({
      property_id: propertyId,
      checkout_date: checkoutDate,
      checkin_date: checkinDate,
      guest_name_out: guestOut,
      guest_name_in: guestIn,
      status: 'upcoming',
      source: 'ical',
    });
  }

  return turnovers;
}

function extractGuestName(summary) {
  if (!summary) return null;
  // Airbnb format: "Reserved - John Smith" or just "Reserved"
  if (summary.toLowerCase().startsWith('reserved')) {
    const parts = summary.split(' - ');
    return parts.length > 1 ? parts.slice(1).join(' - ').trim() : 'Reserved';
  }
  // Vrbo/other format: just the guest name or "Booked"
  if (summary.toLowerCase() === 'booked') return 'Booked';
  return summary.trim();
}

// ---- Sync Logic ----

export async function syncProperty(propertyId, icalUrl) {
  if (!icalUrl) return { success: false, message: 'No iCal URL set for this property' };

  try {
    // Fetch the iCal feed
    let icalText;
    if (DEMO_MODE) {
      icalText = demoDb.getDemoIcal(propertyId);
      if (!icalText) return { success: false, message: 'No demo iCal data for this property' };
    } else {
      const response = await fetch(CORS_PROXY + encodeURIComponent(icalUrl));
      if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      icalText = await response.text();
    }

    // Parse events
    const events = parseIcal(icalText);
    if (events.length === 0) return { success: true, created: 0, skipped: 0, message: 'No bookings found in calendar' };

    // Generate turnovers
    const newTurnovers = generateTurnoversFromEvents(events, propertyId);

    // Get existing turnovers for this property to avoid duplicates
    let existingTurnovers;
    if (DEMO_MODE) {
      existingTurnovers = demoDb.getTurnovers().filter(t => t.property_id === propertyId);
    } else {
      const { data } = await supabase
        .from('turnovers')
        .select('checkout_date, checkin_date')
        .eq('property_id', propertyId);
      existingTurnovers = data || [];
    }

    // Filter out turnovers that already exist (match on checkout date)
    const toCreate = newTurnovers.filter(nt =>
      !existingTurnovers.some(et => et.checkout_date === nt.checkout_date)
    );

    // Create new turnovers
    const user = getCurrentUser();
    let created = 0;

    for (const turnover of toCreate) {
      turnover.user_id = user.id;
      if (DEMO_MODE) {
        demoDb.insertTurnover(turnover);
      } else {
        const { error } = await supabase.from('turnovers').insert({
          user_id: turnover.user_id,
          property_id: turnover.property_id,
          checkout_date: turnover.checkout_date,
          checkin_date: turnover.checkin_date,
          guest_name_out: turnover.guest_name_out,
          guest_name_in: turnover.guest_name_in,
          notes: null,
          status: turnover.status,
        });
        if (!error) created++;
        else console.error('Insert turnover error:', error);
      }
      if (DEMO_MODE) created++;
    }

    return {
      success: true,
      created,
      skipped: newTurnovers.length - created,
      total: events.length,
      message: created > 0
        ? `Synced! ${created} new turnover${created > 1 ? 's' : ''} created.`
        : `Up to date. ${newTurnovers.length === 0 ? 'No upcoming turnovers in feed.' : 'All turnovers already exist.'}`,
    };
  } catch (err) {
    console.error('iCal sync error:', err);
    return { success: false, message: 'Sync failed: ' + err.message };
  }
}

export async function syncAllProperties(properties) {
  const results = [];
  for (const prop of properties) {
    if (prop.ical_url) {
      const result = await syncProperty(prop.id, prop.ical_url);
      results.push({ property: prop.name, ...result });
    }
  }

  // Reload data after sync
  await loadTurnovers();
  await loadTasks();

  return results;
}
