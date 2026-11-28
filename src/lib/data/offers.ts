import snapshot from './offers.generated.json' with { type: 'json' };
import type { Offer } from '../domain/model';

export const offers = snapshot as Offer[];
