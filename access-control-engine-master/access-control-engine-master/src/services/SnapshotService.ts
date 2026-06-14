import { getDb } from '../config/database';
import type { RoleSnapshot } from '../types/advanced';
import type { Role, RoleAssignment, RolePermission } from '../types/domain';

export class SnapshotService {
  async capture(
    tenantId: string,
    label: string,
    data: {
      roles: Role[];
      roleAssignments: RoleAssignment[];
      rolePermissions: RolePermission[];
    }
  ): Promise<RoleSnapshot> {
    const [row] = await getDb()('role_snapshots')
      .insert({
        tenant_id: tenantId,
        label,
        captured_at: new Date(),
        snapshot_data: JSON.stringify(data),
      })
      .returning('*');

    return {
      id: String(row.id),
      tenantId,
      label,
      capturedAt: new Date(String(row.captured_at)),
      snapshotData: data,
    };
  }
}
