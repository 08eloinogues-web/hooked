import type { Difficulty, ProductionId } from '../../career/catalog';
import type { Production } from '../Production';
import type { Stage } from '../Stage';
import { CollapsingSet } from './collapsingSet';
import { GreenThumb } from './greenThumb';
import { LastSecond } from './lastSecond';
import { PerfectTake } from './perfectTake';
import { BigEscape, HighSpeed } from './wheels';
import { Fragile } from '../jobs/fragile';
import { SendDerek } from '../jobs/sendderek';
import { RanYesterday } from '../jobs/ranyesterday';
import { WrongHero } from './wrongHero';

const ALL: Record<ProductionId, new (h: Stage, d: Difficulty, seed: number) => Production> = { green_thumb: GreenThumb, last_second: LastSecond, collapsing_set: CollapsingSet, big_escape: BigEscape, wrong_hero: WrongHero, high_speed: HighSpeed, perfect_take: PerfectTake, fragile: Fragile, ran_yesterday: RanYesterday, send_derek: SendDerek };
export const produce = (id: ProductionId, h: Stage, d: Difficulty, seed = 1) => new ALL[id](h, d, seed);
