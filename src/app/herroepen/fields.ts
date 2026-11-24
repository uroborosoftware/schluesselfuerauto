export const fields = [
  { name: 'name', label: 'withdraw.name', type: 'text', maxLength: 120, required: true, autoComplete: 'name' },
  { name: 'email', label: 'withdraw.email', type: 'email', maxLength: 254, required: true, autoComplete: 'email' },
  { name: 'orderNumber', label: 'withdraw.orderNumber', type: 'text', maxLength: 120, required: true },
  { name: 'orderDate', label: 'withdraw.orderDate', type: 'date', maxLength: 10, required: false },
  { name: 'items', label: 'withdraw.items', type: 'textarea', maxLength: 2000, required: false },
  { name: 'note', label: 'withdraw.note', type: 'textarea', maxLength: 2000, required: false },
] as const;

export type WithdrawalValues = Record<(typeof fields)[number]['name'], string>;