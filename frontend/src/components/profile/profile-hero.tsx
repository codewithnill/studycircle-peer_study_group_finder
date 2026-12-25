// "use client" must be the very first line. the photos are loaded in the browser.
"use client";

// borrows ReactNode, the type for "anything React can draw".
import type { ReactNode } from "react";
// borrows the round picture.
import { UserAvatar } from "@/components/profile/user-avatar";
// borrows the hook that downloads a private photo.
import { usePhoto } from "@/hooks/use-photo";
// borrows the shape of a public profile.
import type { PublicProfile } from "@/types/profile";

type ProfileHeroProps = {
  profile: PublicProfile;
  // an optional button shown beside the name.
  action?: ReactNode;
};

// the top card of a profile: cover photo, profile photo, name, department, and year.
// both profile pages use it, so they look the same.
export function ProfileHero({ profile, action }: ProfileHeroProps) {
  // downloads both photos. a null address sends no request.
  const avatar = usePhoto(profile.avatar_url);
  const cover = usePhoto(profile.cover_url);
  // joins the two facts with a dot and leaves out the empty ones.
  const details = [profile.department, profile.academic_year ? `Year ${profile.academic_year}` : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-glow">
      {/* the cover keeps the same 3 to 1 shape that the server saves. */}
      <div className="aspect-3/1 w-full bg-linear-to-br from-primary-strong/40 via-surface-raised to-electric/30">
        {cover && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt={`Cover photo of ${profile.name}`} className="h-full w-full object-cover" />
        )}
      </div>

      <div className="flex flex-col gap-3 px-5 pb-6 sm:flex-row sm:items-end sm:gap-5 sm:px-8">
        {/* the negative margin pulls the circle up over the cover. "relative" keeps it on top. */}
        <UserAvatar
          name={profile.name}
          src={avatar}
          className="relative -mt-12 h-24 w-24 text-2xl ring-4 ring-surface sm:-mt-16 sm:h-32 sm:w-32 sm:text-3xl"
        />
        <div className="min-w-0 flex-1 sm:pt-4">
          <h1 className="font-display text-2xl font-bold tracking-tight wrap-break-word sm:text-3xl">{profile.name}</h1>
          <p className="mt-1 text-sm wrap-break-word text-muted">{details || "No department or year added yet."}</p>
        </div>
        {action}
      </div>
    </div>
  );
}
