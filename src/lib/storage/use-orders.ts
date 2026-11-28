'use client';

import { useSyncExternalStore } from 'react';
import { emptyOrders, getOrders, subscribeToOrders } from './orders';

export function useOrders() {
  return useSyncExternalStore(subscribeToOrders, getOrders, emptyOrders);
}
