// The three forms of the site, as the server accepts them. A field that is not listed here is dropped, so a field
// added to a form in templates/ must be added here too (and it then shows in the inbox and in the CSV export).
const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;
const PHONE = /^[+\d(][\d\s().-]{5,}$/;

const clinic = { label: 'Clinic or hospital', max: 160 };
const name = { label: 'Name', max: 120 };
const email = { label: 'Email', max: 200, kind: 'email' };
const brand = { label: 'Brand', max: 80 };

export const FORMS = {
  visit: {
    label: 'Rep visit request',
    plural: 'Rep visits',
    fields: { clinic: { ...clinic, required: true }, name: { ...name, required: true }, phone: { label: 'Phone', max: 40, kind: 'phone', required: true }, email: { ...email, required: true }, brand },
  },
  visuals: {
    label: 'Visuals request',
    plural: 'Visuals',
    fields: { clinic: { ...clinic, required: true }, name: { ...name, required: true }, email: { ...email, required: true }, brand, need: { label: 'What they need', max: 80 } },
  },
  feedback: {
    label: 'Feedback',
    plural: 'Feedback',
    fields: { role: { label: 'From', max: 80 }, topic: { label: 'About', max: 80 }, message: { label: 'Feedback', max: 4000, multiline: true, required: true }, name, email },
  },
};

/** The hidden field no person fills in. A form that arrives with it filled is dropped without a word. */
export const TRAP = 'note2';

/** Every field name used by any form, in a steady order (the CSV columns). */
export const ALL_FIELDS = [...new Set(Object.values(FORMS).flatMap((f) => Object.keys(f.fields)))];

/**
 * Read one form out of what the browser sent.
 * get(name) returns the raw value. Answers { data } when it is fine, { errors: { field: reason } } when not.
 */
export function readFields(form, get) {
  const data = {};
  const errors = {};
  for (const [key, f] of Object.entries(form.fields)) {
    const raw = get(key);
    let v = typeof raw === 'string' ? raw : '';
    // no control characters; a one-line field keeps no line breaks either
    v = v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, ' ');
    if (!f.multiline) v = v.replace(/\s+/g, ' ');
    v = v.trim();
    if (!v) { if (f.required) errors[key] = 'missing'; continue; }
    if (v.length > f.max) { errors[key] = 'too long'; continue; }
    if (f.kind === 'email' && !EMAIL.test(v)) { errors[key] = 'not an email address'; continue; }
    if (f.kind === 'phone' && !PHONE.test(v)) { errors[key] = 'not a phone number'; continue; }
    data[key] = v;
  }
  return Object.keys(errors).length ? { errors } : { data };
}
