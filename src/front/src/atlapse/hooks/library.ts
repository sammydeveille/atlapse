import type { SourceId } from '../data/contract';
import { q } from '../data/queries';

export const libraryQuery = (id: string, sources: SourceId[]) => q.lite(id, sources);
