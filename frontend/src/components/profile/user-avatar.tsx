// borrows the helper that gives each person one color.
import { avatarColor } from "@/lib/avatar";
// borrows the helper that makes two letters from a name.
import { getInitials } from "@/lib/initials";

type UserAvatarProps = {
  // the id of the person. it decides the color.
  userId: number;
  name: string;
  // the local address of the photo, or null for the letters.
  src: string | null;
  // size and text classes from the place that uses the circle.
  className: string;
};

// a round picture of a person: the photo when there is one, two letters when there is none.
// it is decoration only, because the name is always written next to it.
export function UserAvatar({ userId, name, src, className }: UserAvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-linear-to-br font-display font-bold text-white ${avatarColor(userId)} ${className}`}
    >
      {src ? (
        // a plain <img>, because the address is a local one that next/image cannot resize.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="h-full w-full object-cover" />
      ) : (
        getInitials(name)
      )}
    </span>
  );
}
