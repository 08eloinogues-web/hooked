import type { PersonId } from '../org/catalog';
import type { Actor } from '../play/Cast';
export type CastMap = Partial<Record<PersonId, Actor>>;
