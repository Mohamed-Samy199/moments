export const EVENT_TYPES = Object.freeze([
  'birthday',
  'engagement',
  'wedding',
  'anniversary',
  'graduation',
  'babyShower',
  'familyGathering',
  'custom',
]);

export const EVENT_STATUSES = Object.freeze(['draft', 'published']);
export const USER_ROLES = Object.freeze(['user', 'admin']);
export const MEDIA_TYPES = Object.freeze(['image', 'video']);
export const RSVP_STATUSES = Object.freeze(['attending', 'declined', 'maybe']);
export const MAX_MEDIA_ITEMS_PER_EVENT = 10;
export const EVENT_TEMPLATE_IDS = Object.freeze([
  'elegant_romantic',
  'minimal_modern',
  'birthday_celebration',
]);
export const DEFAULT_EVENT_TEMPLATE_ID = 'elegant_romantic';
