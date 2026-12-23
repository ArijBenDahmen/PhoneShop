export const notifications = [
  {
    id: 'n1',
    type: 'lowStock',
    read: false,
    createdAt: '2026-12-23T08:10:00',
    payload: { name: 'Coque transparente iPhone 15' },
    href: '/stock',
  },
  {
    id: 'n2',
    type: 'repairReady',
    read: false,
    createdAt: '2026-12-22T16:40:00',
    payload: { device: 'Samsung Galaxy A34' },
    href: '/repairs',
  },
  {
    id: 'n3',
    type: 'invoiceDue',
    read: true,
    createdAt: '2026-12-21T09:00:00',
    payload: { ref: 'FA-2026-0039' },
    href: '/purchases',
  },
]
