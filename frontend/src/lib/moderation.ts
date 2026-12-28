// the words and requests of every admin action on users and groups, kept in one place.

// borrows the one shared api client. it adds the login cookie to every request.
import { api } from "@/lib/api";
// borrows the shape of one question. "import type" loads no running code.
import type { ModerationQuestion } from "@/components/admin/moderation-dialog";
// borrows the shape of a user row and of a group row.
import type { AdminGroup, AdminUser } from "@/types/admin";

// the question before an account is suspended.
export function suspendQuestion(user: AdminUser): ModerationQuestion {
  return {
    title: `Suspend ${user.name}?`,
    detail: `${user.name} can not log in. Groups they lead get a new leader.`,
    confirmLabel: "Suspend",
    busyLabel: "Suspending...",
    doneMessage: `${user.name} was suspended.`,
    danger: true,
    needsReason: true,
    run: (reason) => api.post(`/admin/users/${user.id}/suspend`, { reason }),
  };
}

// the question before a suspension is lifted. the server asks for no reason.
export function unsuspendQuestion(user: AdminUser): ModerationQuestion {
  return {
    title: `Unsuspend ${user.name}?`,
    detail: `${user.name} can log in again. Old leader roles do not come back.`,
    confirmLabel: "Unsuspend",
    busyLabel: "Unsuspending...",
    doneMessage: `${user.name} was unsuspended.`,
    needsReason: false,
    run: () => api.post(`/admin/users/${user.id}/unsuspend`),
  };
}

// the question before an account is deleted.
export function deleteUserQuestion(user: AdminUser): ModerationQuestion {
  return {
    title: `Delete ${user.name}?`,
    detail: "The account is closed for good.",
    warning: "This can not be undone.",
    confirmLabel: "Delete account",
    busyLabel: "Deleting...",
    doneMessage: `${user.name} was deleted.`,
    danger: true,
    needsReason: true,
    // a "delete" request carries its body under "data".
    run: (reason) => api.delete(`/admin/users/${user.id}`, { data: { reason } }),
  };
}

// the question before a group is removed.
export function removeGroupQuestion(group: AdminGroup): ModerationQuestion {
  return {
    title: `Remove "${group.title}"?`,
    detail: "Members lose access. Waiting requests are rejected and coming sessions are cancelled.",
    confirmLabel: "Remove group",
    busyLabel: "Removing...",
    doneMessage: `"${group.title}" was removed.`,
    danger: true,
    needsReason: true,
    run: (reason) => api.post(`/admin/groups/${group.id}/remove`, { reason }),
  };
}

// the question before a removed group comes back.
export function restoreGroupQuestion(group: AdminGroup): ModerationQuestion {
  return {
    title: `Restore "${group.title}"?`,
    detail: "Members get access again. Cancelled sessions do not come back.",
    confirmLabel: "Restore",
    busyLabel: "Restoring...",
    doneMessage: `"${group.title}" was restored.`,
    needsReason: false,
    run: () => api.post(`/admin/groups/${group.id}/restore`),
  };
}

// the question before a group gets the private admin mark.
export function flagGroupQuestion(group: AdminGroup): ModerationQuestion {
  return {
    title: `Flag "${group.title}"?`,
    detail: "A private mark for admins. Students do not see it.",
    confirmLabel: "Flag group",
    busyLabel: "Flagging...",
    doneMessage: `"${group.title}" was flagged.`,
    needsReason: true,
    run: (reason) => api.post(`/admin/groups/${group.id}/flag`, { reason }),
  };
}

// the question before the mark is taken away.
export function unflagGroupQuestion(group: AdminGroup): ModerationQuestion {
  return {
    title: `Remove the flag from "${group.title}"?`,
    detail: "The admin mark goes away. Nothing else changes.",
    confirmLabel: "Remove flag",
    busyLabel: "Removing...",
    doneMessage: `The flag was removed from "${group.title}".`,
    needsReason: false,
    run: () => api.post(`/admin/groups/${group.id}/unflag`),
  };
}
