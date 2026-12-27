import { Activity, ActivityKind } from './activity-feed';

export const KINDS: { value: ActivityKind; label: string; icon: string }[] = [
  { value: 'ORDER', label: 'Orders', icon: 'shopping-cart' },
  { value: 'RETURN', label: 'Returns', icon: 'returns' },
  { value: 'PRODUCT', label: 'Products', icon: 'package' },
  { value: 'ONBOARDING', label: 'Onboarding', icon: 'onboarding' },
  { value: 'ORGANIZATION', label: 'Profiles', icon: 'building' },
  { value: 'ACCOUNT', label: 'Accounts', icon: 'user' },
  { value: 'SIGN_IN', label: 'Sign-ins', icon: 'lock' },
];
export const kindIcon = (kind: ActivityKind) => KINDS.find((k) => k.value === kind)!.icon;

/** Between the name of the person and the name of the thing. */
const WORDS: Record<string, string> = {
  PLACED: 'ordered', REPLACED: 'sent a replacement for', PACKED: 'packed', SHIPPED: 'shipped', DELIVERED: 'delivered', CANCELLED: 'cancelled the order for',
  RETURN_REQUESTED: 'wants to send back', RETURN_APPROVED: 'agreed to take back', RETURN_RECEIVED: 'got back', RETURN_COMPLETED: 'paid the customer back for',
  RETURN_REJECTED: 'refused to take back', RETURN_CANCELLED: 'decided to keep',
  EXCHANGE_REQUESTED: 'wants another size of', EXCHANGE_APPROVED: 'agreed to exchange', EXCHANGE_COMPLETED: 'exchanged', EXCHANGE_REJECTED: 'refused to exchange', EXCHANGE_CANCELLED: 'decided to keep',
  CREATED: 'added', UPDATED: 'edited', PRICE_CHANGED: 'changed the price of', DEAL_SET: 'made a deal of', DEAL_REMOVED: 'ended the deal of', PUT_ON_SALE: 'put on sale', TAKEN_OFF_SALE: 'took off sale', ARCHIVED: 'archived', RESTORED: 'restored',
  PICTURE_ADDED: 'added a picture to', PICTURE_REMOVED: 'removed a picture from',
  STOCK_RECEIVED: 'received stock of', STOCK_SOLD: 'recorded a sale of', STOCK_RETURNED: 'took back stock of', STOCK_DAMAGED: 'wrote off damaged stock of', STOCK_CORRECTION: 'corrected the stock of',
  PARTY_CREATED: 'added', PARTY_ONBOARDED: 'added', PARTY_UPDATED: 'renamed', PARTY_STATUS_CHANGED: 'changed the status of',
  ADDRESS_CREATED: 'added an address to', ADDRESS_UPDATED: 'changed an address of', ADDRESS_DELETED: 'removed an address from',
  CONTACT_CREATED: 'added contact details to', CONTACT_UPDATED: 'changed contact details of', CONTACT_DELETED: 'removed contact details from',
  ROLE_ASSIGNED: 'gave a role to', ROLE_REACTIVATED: 'gave a role back to', ROLE_REVOKED: 'took a role from',
  RELATION_CREATED: 'linked another organization to', RELATION_STATUS_CHANGED: 'changed a relationship of',
  USER_ASSOCIATED: 'gave a login access to', USER_REACTIVATED: 'gave a login access to', USER_UNASSOCIATED: 'took a login away from',
  WORKFLOW_STARTED: 'started onboarding for', WORKFLOW_RESUMED: 'continued onboarding for', WORKFLOW_CANCELLED: 'stopped onboarding for', INSTANCE_CANCELLED: 'stopped onboarding for',
  SUBMIT_BASIC: 'filled in the basic details of', SUBMIT_BUSINESS: 'filled in the business details of', SUBMIT_BANK: 'filled in the bank details of',
  APPROVE: 'approved', REQUEST_CORRECTION: 'asked for corrections from', RESUBMIT: 'sent corrections for',
};

/** Things people do to their own account need no object: "Priya signed in". */
const OWN_ACCOUNT: Record<string, string> = {
  LOGIN_SUCCESS: 'signed in', LOGOUT: 'signed out', LOGOUT_ALL_SESSIONS: 'signed out everywhere', CREATE_USER: 'created an account',
  PASSWORD_RESET_REQUESTED: 'asked for a new password', PASSWORD_RESET_COMPLETED: 'chose a new password', ACCOUNT_LOCKED: 'was locked out after five wrong passwords',
  TOKEN_REUSE_DETECTED: 'was signed out everywhere, because an old sign-in was used again', SESSION_REVOKED: 'was signed out',
  UPDATE_USER_STATUS: 'had the account status changed', ASSIGN_USER_ROLE: 'got a role', REVOKE_USER_ROLE: 'lost a role',
};
const OTHERS_ACCOUNT: Record<string, string> = {
  CREATE_USER: 'created the account', UPDATE_USER_STATUS: 'changed the status of', ASSIGN_USER_ROLE: 'gave a role to', REVOKE_USER_ROLE: 'took a role from', SESSION_REVOKED: 'signed out',
};

const plain = (code: string) => code.toLowerCase().replaceAll('_', ' ');
const automatic = (actor: string) => actor === 'SYSTEM' || actor.endsWith('-service');

export const actorName = (a: Activity) => a.actorName ?? (automatic(a.actor) ? 'The system' : a.actor);

/** What was done, and to what. `route` opens it. */
export function describe(a: Activity): { verb: string; subject: string; route: string[] | null } {
  if (a.kindCode === 'ACCOUNT' || a.kindCode === 'SIGN_IN') {
    const own = a.actor === a.subjectName;
    return own ? { verb: OWN_ACCOUNT[a.eventCode] ?? plain(a.eventCode), subject: '', route: null }
      : { verb: OTHERS_ACCOUNT[a.eventCode] ?? plain(a.eventCode), subject: a.subjectName ?? '', route: ['/admin/users', a.subjectReferenceId] };
  }
  const verb = WORDS[a.eventCode] ?? plain(a.eventCode);
  switch (a.kindCode) {
    case 'ORDER': return { verb, subject: a.subjectName ?? a.subjectReferenceId, route: ['/order/list', a.subjectReferenceId] };
    case 'RETURN': return { verb, subject: a.subjectName ?? a.subjectReferenceId, route: ['/order/returns', a.subjectReferenceId] };
    case 'PRODUCT': return { verb, subject: a.subjectName ?? a.subjectReferenceId, route: ['/product/list', a.subjectReferenceId] };
    default: return { verb, subject: a.organizationName ?? a.organizationReferenceId ?? '', route: a.organizationReferenceId ? ['/party/people', a.organizationReferenceId] : null };
  }
}

/** Only details that say more than the sentence does. */
export function detailOf(a: Activity): string {
  if (!a.detail) return '';
  if (a.kindCode === 'SIGN_IN' || a.detail === 'START') return '';
  if (a.kindCode === 'ONBOARDING') return a.detail === 'END_SUCCESS' ? 'Onboarding finished' : `Next: ${plain(a.detail)}`;
  if (a.kindCode === 'ORGANIZATION') return /^(ROLE_ASSIGNED|ROLE_REVOKED|RELATION|PARTY_STATUS)/.test(a.eventCode) ? sentence(a.detail) : '';
  if (a.kindCode === 'ACCOUNT') return /^(UPDATE_USER_STATUS|ASSIGN|REVOKE)/.test(a.eventCode) ? sentence(a.detail) : '';
  return a.detail;
}

/** "Party role assigned: SELLER_ADMIN" becomes "Party role assigned: Seller admin". */
const sentence = (text: string) => text.replace(/\b[A-Z][A-Z_]{2,}\b/g, (code) => code[0] + plain(code).slice(1));

export interface ActivityGroup { first: Activity; rest: Activity[] }
export interface ActivityDay { day: string; groups: ActivityGroup[] }

const dayOf = (a: Activity) => new Date(a.at).toDateString();

/** By day. When somebody does the same thing several times in a row, it counts as one entry that can be opened. */
export function byDay(activities: Activity[]): ActivityDay[] {
  const days: ActivityDay[] = [];
  for (const a of activities) {
    let day = days.at(-1);
    if (!day || dayOf(day.groups[0].first) !== dayOf(a)) days.push((day = { day: a.at, groups: [] }));
    const last = day.groups.at(-1);
    if (last && last.first.kindCode === a.kindCode && last.first.eventCode === a.eventCode && last.first.actor === a.actor) last.rest.push(a);
    else day.groups.push({ first: a, rest: [] });
  }
  return days;
}
