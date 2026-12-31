import { contract, Difficulty, ProductionId } from '../../org/catalog';
import type { Production } from '../Production';
import type { Stage } from '../Stage';
import { BigEscape, HighSpeed } from './wheels';
import { Fragile } from '../jobs/fragile';
import { LightStreet } from '../jobs/lightstreet';
import { SendDerek } from '../jobs/sendderek';
import { RanYesterday } from '../jobs/ranyesterday';

const ALL: Partial<Record<ProductionId, new (h: Stage, d: Difficulty, seed: number, id: ProductionId) => Production>> = { big_escape: BigEscape, high_speed: HighSpeed, fragile: Fragile, ran_yesterday: RanYesterday, send_derek: SendDerek, light_street: LightStreet };
export const produce = (id: ProductionId, h: Stage, d: Difficulty, seed = 1) => new ALL[contract(id).on ?? id]!(h, d, seed, id);
