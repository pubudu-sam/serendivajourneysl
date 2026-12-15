/**
 * Serendiva Journeys – enquiry form backend (SRS FR-23, FR-24, FR-40, FR-41).
 *
 * Setup (see README, step 4):
 *  1. Create a Google Sheet. Extensions → Apps Script. Paste this file.
 *  2. Project Settings → Script properties:
 *       OWNER_EMAIL       = the address that receives enquiries
 *       BUSINESS_NAME     = Serendiva Journeys
 *       WHATSAPP_NUMBER   = 94771234567 (digits only)
 *       TURNSTILE_SECRET  = secret key from Cloudflare Turnstile (optional but recommended)
 *  3. Run setup() once and approve the permissions.
 *  4. Deploy → New deployment → Web app. Execute as: Me. Who has access: Anyone.
 *  5. Copy the web app URL into Site settings → "Enquiry form endpoint" in the CMS.
 */

const SHEET_NAME = 'Bookings';
const STATUSES = ['New', 'Quoted', 'Confirmed', 'Completed', 'Cancelled'];
const HEADERS = [
  'Reference', 'Received', 'Status', 'Name', 'Email', 'Phone / WhatsApp', 'Country',
  'Tour or service', 'Transport', 'Vehicle', 'Arrival date', 'Departure date', 'Adults', 'Children',
  'Flight', 'Arrival time', 'Pickup address', 'Budget', 'Message', 'How they heard', 'Consent',
  'Quoted price (USD)', 'Deposit (USD)', 'Assigned driver', 'Internal notes', 'Cancellation reason',
];

function props_() { return PropertiesService.getScriptProperties(); }

/** Run once: creates the Bookings sheet, headers, status dropdown and colours (FR-71, FR-73). */
function setup() {
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold').setBackground('#173d35').setFontColor('#ffffff');
  sh.setFrozenRows(1);
  const statusCol = sh.getRange(2, 3, sh.getMaxRows() - 1, 1);
  statusCol.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).build());
  const colours = { New: '#dceaf7', Quoted: '#f3e9d2', Confirmed: '#d9f0e5', Completed: '#e4e6e1', Cancelled: '#f8deda' };
  const rules = STATUSES.map((s) => SpreadsheetApp.newConditionalFormatRule()
    .whenFormulaSatisfied(`=$C2="${s}"`).setBackground(colours[s]).setRanges([sh.getRange(2, 1, sh.getMaxRows() - 1, HEADERS.length)]).build());
  sh.setConditionalFormatRules(rules);
}

function doGet() {
  return json_({ ok: true, service: 'Serendiva Journeys enquiries' });
}

function doPost(e) {
  try {
    const d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (d.website) return json_({ ok: true, reference: 'SJ-0000' }); // honeypot hit: pretend success
    const required = ['name', 'email', 'phone', 'country', 'tour', 'startDate', 'adults'];
    const missing = required.filter((k) => !String(d[k] || '').trim());
    if (missing.length) return json_({ ok: false, error: 'Missing: ' + missing.join(', ') });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) return json_({ ok: false, error: 'Invalid email' });
    if (!verifyTurnstile_(d.turnstileToken)) return json_({ ok: false, error: 'Spam check failed' });

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    let ref;
    try {
      ref = nextReference_();
      const sh = SpreadsheetApp.getActive().getSheetByName(SHEET_NAME);
      const clean = (v) => String(v || '').replace(/^[=+\-@]/, "'$&").slice(0, 2000); // stop formula injection
      sh.insertRowBefore(2); // newest first (FR-70)
      sh.getRange(2, 1, 1, HEADERS.length).setValues([[
        ref, new Date(), 'New', clean(d.name), clean(d.email), clean(d.phone), clean(d.country),
        clean(d.tour), clean(d.tripType), clean(d.vehicle), clean(d.startDate), clean(d.endDate), Number(d.adults) || 1, Number(d.children) || 0,
        clean(d.flight), clean(d.arrivalTime), clean(d.pickup), clean(d.budget), clean(d.message), clean(d.source), 'Yes ' + new Date().toISOString(),
        '', '', '', '', '',
      ]]);
    } finally {
      lock.releaseLock();
    }

    sendEmails_(ref, d);
    return json_({ ok: true, reference: ref });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'Server error' });
  }
}

function nextReference_() {
  const year = new Date().getFullYear();
  const key = 'counter_' + year;
  const n = Number(props_().getProperty(key) || 0) + 1;
  props_().setProperty(key, String(n));
  return 'SJ-' + year + '-' + String(n).padStart(4, '0');
}

function verifyTurnstile_(token) {
  const secret = props_().getProperty('TURNSTILE_SECRET');
  if (!secret) return true; // not configured yet
  if (!token) return false;
  const res = UrlFetchApp.fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'post', payload: { secret: secret, response: token }, muteHttpExceptions: true,
  });
  return JSON.parse(res.getContentText()).success === true;
}

function sendEmails_(ref, d) {
  const owner = props_().getProperty('OWNER_EMAIL') || Session.getEffectiveUser().getEmail();
  const business = props_().getProperty('BUSINESS_NAME') || 'Serendiva Journeys';
  const wa = (props_().getProperty('WHATSAPP_NUMBER') || '').replace(/\D/g, '');
  const esc = (v) => String(v || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rows = [
    ['Name', d.name], ['Email', d.email], ['Phone / WhatsApp', d.phone], ['Country', d.country],
    ['Tour or service', d.tour], ['Transport', d.tripType], ['Vehicle', d.vehicle],
    ['Dates', d.startDate + (d.endDate ? ' to ' + d.endDate : '')], ['Travellers', (d.adults || 1) + ' adults, ' + (d.children || 0) + ' children'],
    ['Flight', [d.flight, d.arrivalTime].filter(String).join(' at ')], ['Pickup', d.pickup], ['Budget', d.budget],
    ['How they heard', d.source], ['Message', d.message],
  ].filter((r) => String(r[1] || '').trim());
  const table = '<table cellpadding="6" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">' +
    rows.map((r) => '<tr><td style="color:#5e6e68;vertical-align:top">' + esc(r[0]) + '</td><td><b>' + esc(r[1]) + '</b></td></tr>').join('') + '</table>';

  // Owner alert (FR-40)
  MailApp.sendEmail({
    to: owner,
    replyTo: d.email,
    subject: 'New enquiry ' + ref + ' – ' + d.tour + ' – ' + d.name,
    htmlBody: '<h2 style="font-family:Georgia,serif;color:#173d35">New enquiry ' + ref + '</h2>' + table +
      '<p><a href="https://wa.me/' + String(d.phone).replace(/\D/g, '') + '">Reply on WhatsApp</a></p>',
  });

  // Traveller confirmation (FR-41, FR-43)
  MailApp.sendEmail({
    to: d.email,
    replyTo: owner,
    name: business,
    subject: 'We received your enquiry – ' + ref,
    htmlBody:
      '<div style="font-family:Arial,sans-serif;max-width:560px;color:#173d35">' +
      '<div style="background:#173d35;color:#fff;padding:24px"><span style="font-family:Georgia,serif;font-size:24px">' + esc(business) + '</span></div>' +
      '<div style="padding:24px"><p>Dear ' + esc(String(d.name).split(' ')[0]) + ',</p>' +
      '<p>Thank you for your enquiry. Your reference is <b>' + ref + '</b>. We will reply with a personal plan and quote as soon as possible, usually within 24 hours.</p>' +
      table +
      (wa ? '<p style="margin-top:24px"><a href="https://wa.me/' + wa + '?text=' + encodeURIComponent('Hello ' + business + ', my enquiry reference is ' + ref + '.') + '" style="background:#128c4a;color:#fff;padding:12px 18px;text-decoration:none;border-radius:2px">Chat with us on WhatsApp</a></p>' : '') +
      '<p>You can also simply reply to this email.</p><p>Warm regards,<br>' + esc(business) + '</p></div></div>',
  });
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
