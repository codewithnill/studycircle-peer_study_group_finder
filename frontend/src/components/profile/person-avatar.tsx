// "use client" must be the very first line. this part runs in the browser, because it downloads a photo.
"use client";

// borrows the round circle that shows a photo or two letters.
import { UserAvatar } from "@/components/profile/user-avatar";
// borrows the hook that downloads a private photo.
import { usePhoto } from "@/hooks/use-photo";

// the props: who the person is, and the size classes of the circle.
type PersonAvatarProps = {
  userId: number;
  name: string;
  className: string;
};

/**
 * the circle of any person, for lists. it shows the photo when there is one, and colored letters when not.
 * safety: the server only sends the photo to a logged-in person, and never for a suspended account.
 */
export function PersonAvatar({ userId, name, className }: PersonAvatarProps) {
  // "null" while loading, and when the person has no photo.
  const photo = usePhoto(`/api/v1/users/${userId}/avatar`);
  return <UserAvatar userId={userId} name={name} src={photo} className={className} />;
}
