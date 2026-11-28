import snapshot from './offers.generated.json';
import type { Offer } from '../domain/model';

export const offers = snapshot as Offer[];
