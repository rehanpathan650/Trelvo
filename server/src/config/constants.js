export const APP_NAME = 'Trelvo';

export const ROLES = Object.freeze({
  PROVIDER: 'provider',
  ADMIN: 'admin',
});

export const STATUS = Object.freeze({
  DRAFT: 'draft',
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
});

// Providers can keep editing until someone approves them. A rejected profile
// goes back to being editable so they can fix things and resubmit.
export const EDITABLE_STATUSES = [STATUS.DRAFT, STATUS.PENDING, STATUS.REJECTED];

export const CATEGORIES = Object.freeze([
  {
    value: 'cleaning',
    label: 'Home cleaning',
    description: 'Deep cleans, kitchens, bathrooms and move-in or move-out jobs.',
  },
  { value: 'plumbing', label: 'Plumbing', description: 'Leaks, taps, drains, tanks and geyser installs.' },
  { value: 'electrical', label: 'Electrical', description: 'Wiring, switchboards, fans, lights and inverters.' },
  {
    value: 'carpentry',
    label: 'Carpentry',
    description: 'Furniture assembly, repairs, doors, locks and modular fittings.',
  },
  { value: 'painting', label: 'Painting', description: 'Interior and exterior painting, textures and waterproofing.' },
  {
    value: 'appliance_repair',
    label: 'Appliance repair',
    description: 'Washing machines, fridges, microwaves, purifiers and chimneys.',
  },
  { value: 'ac_service', label: 'AC service', description: 'Servicing, gas refills, installation and uninstallation.' },
  {
    value: 'pest_control',
    label: 'Pest control',
    description: 'Termites, cockroaches, bed bugs and general treatments.',
  },
  {
    value: 'salon_women',
    label: 'Salon for women',
    description: 'Waxing, facials, threading, manicures and bridal makeup at home.',
  },
  { value: 'salon_men', label: 'Salon for men', description: 'Haircuts, beard styling, colour and grooming at home.' },
  {
    value: 'massage_spa',
    label: 'Massage and spa',
    description: 'Swedish, deep tissue, aromatherapy and reflexology.',
  },
  { value: 'home_tutoring', label: 'Home tutoring', description: 'School subjects, board exam prep and languages.' },
  { value: 'packers_movers', label: 'Packers and movers', description: 'Packing, local shifting and intercity moves.' },
  { value: 'gardening', label: 'Gardening', description: 'Lawn care, pruning, balcony gardens and plant care.' },
]);

export const CATEGORY_VALUES = CATEGORIES.map((c) => c.value);

export const DOCUMENT_KINDS = Object.freeze([
  { value: 'id_proof', label: 'Government ID', hint: 'Aadhaar, PAN, Voter ID or Passport', required: true },
  {
    value: 'address_proof',
    label: 'Address proof',
    hint: 'Utility bill, rent agreement or bank statement',
    required: true,
  },
  {
    value: 'certificate',
    label: 'Skill certificate',
    hint: 'Training or trade certificate, if you have one',
    required: false,
  },
  { value: 'other', label: 'Other', hint: 'Anything else that helps your application', required: false },
]);

export const DOCUMENT_KIND_VALUES = DOCUMENT_KINDS.map((d) => d.value);
export const REQUIRED_DOCUMENT_KINDS = DOCUMENT_KINDS.filter((d) => d.required).map((d) => d.value);
export const SINGLE_DOCUMENT_KINDS = ['id_proof', 'address_proof'];

export const MAX_DOCUMENTS = 8;

export const COOKIES = Object.freeze({
  ACCESS: 'trelvo_at',
  REFRESH: 'trelvo_rt',
});

export const LOCKOUT = Object.freeze({
  MAX_ATTEMPTS: 5,
  WINDOW_MS: 15 * 60 * 1000,
});

export const ONE_TIME_TOKEN = Object.freeze({
  VERIFY_EMAIL: { type: 'verify_email', ttlMs: 24 * 60 * 60 * 1000 },
  RESET_PASSWORD: { type: 'reset_password', ttlMs: 30 * 60 * 1000 },
});

export const AUDIT_ACTIONS = Object.freeze([
  'auth.login',
  'auth.logout_all',
  'application.viewed',
  'application.approved',
  'application.rejected',
  'document.viewed',
  'security.password_changed',
  'security.2fa_enabled',
  'security.2fa_disabled',
  'security.session_revoked',
]);
