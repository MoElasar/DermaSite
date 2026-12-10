// The forms of the site, as the server accepts them. A field that is not listed here is dropped, so a field
// added to a form in templates/ must be added here too (and it then shows in the inbox and in the CSV export).
const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;
const PHONE = /^[+\d(][\d\s().-]{5,}$/;

const clinic = { label: 'Clinic or hospital', max: 160 };
const name = { label: 'Name', max: 120 };
const email = { label: 'Email', max: 200, kind: 'email' };
const brand = { label: 'Brand', max: 80 };
// the bell switch on a form: only sent, as "Yes", when the visitor turned it on
const updates = { label: 'Wants product news by email', max: 3, oneOf: ['Yes'] };
const rating = { label: 'Rating, 1 to 5', max: 1, oneOf: ['1', '2', '3', '4', '5'] };

export const FORMS = {
  visit: {
    label: 'Rep visit request',
    plural: 'Rep visits',
    fields: { clinic: { ...clinic, required: true }, name: { ...name, required: true }, phone: { label: 'Phone', max: 40, kind: 'phone', required: true }, email: { ...email, required: true }, field: { label: 'Field', max: 40 }, brand, updates },
  },
  visuals: {
    label: 'Visuals request',
    plural: 'Visuals',
    fields: { clinic: { ...clinic, required: true }, name: { ...name, required: true }, email: { ...email, required: true }, brand, need: { label: 'What they need', max: 80 }, updates },
  },
  feedback: {
    label: 'Feedback',
    plural: 'Feedback',
    fields: { rating, role: { label: 'From', max: 80 }, topic: { label: 'About', max: 80 }, message: { label: 'Feedback', max: 4000, multiline: true, required: true }, name, email },
  },
  // contact.html: a message about anything that is not a rep visit
  message: {
    label: 'Message',
    plural: 'Messages',
    fields: { name: { ...name, required: true }, email: { ...email, required: true }, clinic, message: { label: 'Message', max: 4000, multiline: true, required: true } },
  },
  // news.html: an address for product news. Nothing is sent by the site itself; the address waits in the inbox.
  newsletter: {
    label: 'Product news sign-up',
    plural: 'News sign-ups',
    fields: { email: { ...email, required: true }, updates },
  },
  // every page: the quick rating in the footer, five faces over a slider
  quick: {
    label: 'Quick rating',
    plural: 'Quick ratings',
    fields: { rating: { ...rating, required: true } },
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
    if (f.oneOf && !f.oneOf.includes(v)) { errors[key] = 'not one of the choices'; continue; }
    data[key] = v;
  }
  return Object.keys(errors).length ? { errors } : { data };
}
