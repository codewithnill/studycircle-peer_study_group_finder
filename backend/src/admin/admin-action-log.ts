// imports the type of the client inside a transaction and the json type.
import { Prisma } from '../generated/prisma/client';
// imports the action words and the table that says which target type each action uses.
import { ADMIN_ACTION_TARGET_TYPE, AdminAction } from '../common/constants/admin-actions';

// writes one row in the activity log.
// "tx" is the running transaction, so the change and its log row are saved together or not at all.
export async function logAdminAction(
  tx: Prisma.TransactionClient,
  adminId: number,
  action: AdminAction,
  targetId: number | bigint,
  details: Prisma.InputJsonObject = {},
): Promise<void> {
  await tx.adminAction.create({
    data: {
      adminId,
      action,
      // the shared table picks the target type, so the two can never disagree.
      targetType: ADMIN_ACTION_TARGET_TYPE[action],
      // the column is a bigint.
      targetId: BigInt(targetId),
      details,
    },
  });
}
