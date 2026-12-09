import type { OrderStatus } from '../api/types';
import { STATUS_LABEL } from '../lib/format';

export function StatusChip({ status }: { status: OrderStatus }) {
  return <span className={`chip chip--${status.toLowerCase()}`}>{STATUS_LABEL[status]}</span>;
}
