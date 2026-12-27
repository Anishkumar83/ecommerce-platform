import { OrderStatus, ReturnRequest, ReturnStatus } from '../../core/models/order.models';

/** `action` is the button that moves an order into the status. */
export const ORDER_STATUSES: { value: OrderStatus; label: string; badge: string; action: string }[] = [
  { value: 'PLACED', label: 'New', badge: 'PENDING', action: '' },
  { value: 'PACKED', label: 'Packed', badge: 'WARNING', action: 'Mark as packed' },
  { value: 'SHIPPED', label: 'On its way', badge: 'ACTIVE', action: 'Mark as shipped' },
  { value: 'DELIVERED', label: 'Delivered', badge: 'ACTIVE', action: 'Mark as delivered' },
  { value: 'CANCELLED', label: 'Cancelled', badge: 'INACTIVE', action: 'Cancel order' },
];

export const orderStatus = (code: string) => ORDER_STATUSES.find((s) => s.value === code) ?? ORDER_STATUSES[0];

export const RETURN_STATUSES: { value: ReturnStatus; label: string; badge: string }[] = [
  { value: 'REQUESTED', label: 'New', badge: 'PENDING' },
  { value: 'APPROVED', label: 'Agreed', badge: 'WARNING' },
  { value: 'RECEIVED', label: 'Money due', badge: 'WARNING' },
  { value: 'COMPLETED', label: 'Done', badge: 'ACTIVE' },
  { value: 'REJECTED', label: 'Refused', badge: 'INACTIVE' },
  { value: 'CANCELLED', label: 'Withdrawn', badge: 'INACTIVE' },
];
export const returnStatus = (code: string) => RETURN_STATUSES.find((s) => s.value === code) ?? RETURN_STATUSES[0];

const REASONS: Record<string, string> = {
  TOO_SMALL: 'Too small', TOO_BIG: 'Too big', NOT_AS_SHOWN: 'Looks different from the pictures', DAMAGED: 'Arrived damaged', CHANGED_MIND: 'Changed their mind', OTHER: 'Something else',
};
export const returnReason = (code: string) => REASONS[code] ?? code;

/** The button that takes a return to its next step, and what happens then. */
export function returnStep(request: ReturnRequest, to: ReturnStatus): { action: string; explain: string } {
  const exchange = request.kindCode === 'EXCHANGE';
  if (to === 'REJECTED') return { action: 'Refuse', explain: 'The customer sees your reason. This cannot be undone.' };
  if (to === 'APPROVED') {
    return exchange
      ? { action: 'Agree to exchange', explain: 'The new size is set aside right away, so it cannot sell out. The customer is asked to send theirs back.' }
      : { action: 'Agree to return', explain: 'The customer is asked to send it back.' };
  }
  if (to === 'RECEIVED') return { action: 'It has arrived', explain: 'Check the goods first. After this you owe the customer their money.' };
  return exchange
    ? { action: 'It has arrived, send the new size', explain: 'This makes a new order with nothing to pay. You find it under New orders, ready to pack.' }
    : { action: 'Money is paid back', explain: 'Only confirm this once you have paid the customer. The shop does not move money by itself.' };
}
