import type { Effect } from '../types/domain';
import { resolveRoleConflicts, type RoleEffectEntry } from '../utils/conflictUtils';

export class ConflictResolver {
  resolve(entries: RoleEffectEntry[]): Effect | null {
    return resolveRoleConflicts(entries);
  }
}
