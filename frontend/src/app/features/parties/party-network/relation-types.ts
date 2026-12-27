/** Vocabulary shared by the network and relationships pages. */

export interface RelationType {
  code: string;
  /** Reads between two names: "Global Retail Alliance represents Apex Electronics". */
  verb: string;
  hint: string;
}

/** Relationship types a person can pick when creating one. */
export const RELATION_TYPES: RelationType[] = [
  { code: 'MANAGES', verb: 'manages', hint: 'runs its account' },
  { code: 'ONBOARDS', verb: 'onboards', hint: 'brings it onto the platform' },
  { code: 'REPRESENTS', verb: 'represents', hint: 'acts on its behalf' },
  { code: 'PARTNERS_WITH', verb: 'partners with', hint: 'commercial partnership' },
  { code: 'COLLABORATES_WITH', verb: 'collaborates with', hint: 'creator or influencer work' },
  { code: 'SUPPLIES', verb: 'supplies', hint: 'provides products' },
  { code: 'CONTRACTS_WITH', verb: 'contracts with', hint: 'signed agreement' },
  { code: 'OWNS', verb: 'owns', hint: 'parent organization' },
  { code: 'SUBSIDIARY_OF', verb: 'is a subsidiary of', hint: 'child organization' },
];

/** Types that can be filtered on: the above plus ones that only exist in stored records. */
export const RELATION_FILTERS: string[] = [...RELATION_TYPES.map((t) => t.code), 'REPRESENTED_BY'];

export const ROLE_CODES = ['PLATFORM', 'PARTNER', 'SELLER', 'CREATOR', 'INFLUENCER', 'CUSTOMER'];

export function relationVerb(code: string): string {
  if (code === 'REPRESENTED_BY') return 'is represented by';
  return RELATION_TYPES.find((t) => t.code === code)?.verb ?? relationLabel(code);
}

export function relationLabel(code: string): string {
  return code.replace(/_/g, ' ').toLowerCase();
}

export interface RelationFamily {
  label: string;
  codes: string[];
  colour: string;
}

/** One colour per kind of link. The label on each link tells apart types that share a colour. */
export const RELATION_FAMILIES: RelationFamily[] = [
  { label: 'Manages, onboards', codes: ['MANAGES', 'ONBOARDS'], colour: 'var(--chart-1)' },
  { label: 'Represents', codes: ['REPRESENTS', 'REPRESENTED_BY'], colour: 'var(--chart-2)' },
  { label: 'Partners with', codes: ['PARTNERS_WITH'], colour: 'var(--chart-3)' },
  { label: 'Collaborates with', codes: ['COLLABORATES_WITH'], colour: 'var(--chart-4)' },
  { label: 'Supplies, contracts', codes: ['SUPPLIES', 'CONTRACTS_WITH'], colour: 'var(--chart-5)' },
  { label: 'Ownership and other', codes: [], colour: 'var(--chart-6)' },
];

export function familyIndex(code: string): number {
  const index = RELATION_FAMILIES.findIndex((f) => f.codes.includes(code));
  return index === -1 ? RELATION_FAMILIES.length - 1 : index;
}
