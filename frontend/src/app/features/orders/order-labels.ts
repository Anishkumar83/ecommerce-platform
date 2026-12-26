import { OrderStatus } from '../../core/models/order.models';

/** `action` is the button that moves an order into the status. */
export const ORDER_STATUSES: { value: OrderStatus; label: string; badge: string; action: string }[] = [
  { value: 'PLACED', label: 'New', badge: 'PENDING', action: '' },
  { value: 'PACKED', label: 'Packed', badge: 'WARNING', action: 'Mark as packed' },
  { value: 'SHIPPED', label: 'On its way', badge: 'ACTIVE', action: 'Mark as shipped' },
  { value: 'DELIVERED', label: 'Delivered', badge: 'ACTIVE', action: 'Mark as delivered' },
  { value: 'CANCELLED', label: 'Cancelled', badge: 'INACTIVE', action: 'Cancel order' },
];

export const orderStatus = (code: string) => ORDER_STATUSES.find((s) => s.value === code) ?? ORDER_STATUSES[0];
