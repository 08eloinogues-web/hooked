import { contract, Difficulty, ProductionId } from '../../org/catalog';
import type { Stage } from '../Stage';
import { Fragile } from './fragile';
import { RanYesterday } from './ranyesterday';
import type { Work } from './Work';

const ALL: Partial<Record<ProductionId, new (h: Stage, d: Difficulty, seed: number, id: ProductionId) => Work>> = { fragile: Fragile, ran_yesterday: RanYesterday };
/** Un trabajo listo para montarse. */
export const trabajo = (id: ProductionId, h: Stage, d: Difficulty, seed = 1) => new ALL[contract(id).on ?? id]!(h, d, seed, id);
