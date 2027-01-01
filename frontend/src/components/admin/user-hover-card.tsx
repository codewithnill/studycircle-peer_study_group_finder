// "use client" must be the very first line. this part reacts to the mouse and the keyboard in the browser.
"use client";

// borrows useEffect (run code after a draw), useRef (keep a value without a redraw), and useState (remember a value).
import { useEffect, useRef, useState } from "react";
// borrows createPortal. it draws something at the end of the page, outside its parent box.
import { createPortal } from "react-dom";
// borrows Link, to move between pages without a full reload.
import Link from "next/link";
// borrows the card colors of a person.
import { cardLook } from "@/lib/avatar";
// borrows the round picture of a person.
import { UserAvatar } from "@/components/profile/user-avatar";
// borrows the shared button look.
import { flatButtonStyles } from "@/components/ui/button-styles";
// borrows the drawing of one person.
import { PersonIcon } from "@/components/ui/icons";
// borrows the hook that downloads a private photo.
import { usePhoto } from "@/hooks/use-photo";
// borrows the call that reads the public profile of one person.
import { getPublicProfile } from "@/lib/profile";
// borrows the helper that writes a moment as a day, for example "12 Dec 2026".
import { formatDay, useAdminData } from "@/lib/admin";
// borrows the shapes of a user row, of one person's full reply, and of a public profile.
import type { AdminStudent, AdminUser, NamedItem } from "@/types/admin";
import type { PublicProfile } from "@/types/profile";

// waiting times in milliseconds (1000 make one second).
const OPEN_DELAY_MS = 500;
const CLOSE_DELAY_MS = 300;
// the photos start to download this soon, before the card opens. a quick pass of the mouse downloads nothing.
const PRELOAD_DELAY_MS = 100;

// the size of the card in pixels. the height is a safe guess, used only to pick above or below.
const CARD_WIDTH = 288;
const CARD_HEIGHT = 400;
// the free space between the card and the name, or the edge of the window.
const GAP = 8;

// the short word for each study year.
const YEAR_WORDS: Record<number, string> = { 1: "1st", 2: "2nd", 3: "3rd", 4: "4th", 5: "5th", 6: "6th" };

// where the card is drawn, counted from the top left corner of the window,
// and which box of the page it is drawn inside.
type Position = { top: number; left: number; root: Element };

// what the card shows. a row that only knows an id and a name gets the rest a moment later,
// so every other fact may be missing.
type CardPerson = {
  id: number;
  name: string;
  role?: AdminUser["role"];
  status?: AdminUser["status"];
  department?: string | null;
  academic_year?: number | null;
  created_at?: string;
  // true when the source does not tell the join day, so the box is left out.
  hideJoined?: boolean;
};

// what the card draws: the person, the two photos, and the number of subjects ("..." while loading).
type CardData = { avatar: string | null; cover: string | null; subjects: string };

/**
 * the "view profile" button of one person. it works for suspended accounts too,
 * because the admin page reads them through its own route.
 */
export function ViewProfileButton({ user }: { user: AdminUser }) {
  return (
    <Link href={`/users/${user.id}`} aria-label={`View profile of ${user.name}`} className={`${flatButtonStyles({ variant: "outline", size: "sm" })} whitespace-nowrap`}>
      <PersonIcon className="h-4 w-4 text-accent" />
      View profile
    </Link>
  );
}

// the small round label inside the card.
const LABEL = "rounded-full px-3 py-0.5 text-xs";

/**
 * a hook (a reusable piece of react logic) that downloads what the card shows: the profile and two photos.
 * nothing is asked for until "wanted" turns true. the result stays while the row is on the screen,
 * so a second hover shows the photos at once.
 */
function useCardData(user: AdminUser, wanted: boolean) {
  // the public profile gives the addresses of the two photos, and the subjects.
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const isSuspended = user.status === "suspended";

  useEffect(() => {
    // safety: the server refuses the profile of a suspended account, so no request is sent.
    if (!wanted || isSuspended) return;
    // turns true when the row leaves the screen, so a late reply is ignored.
    let ignore = false;
    getPublicProfile(String(user.id))
      .then((result) => {
        if (!ignore) setProfile(result);
      })
      // a failure is not shown. the card still works with letters and a colored cover.
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [user.id, wanted, isSuspended]);

  // both stay "null" while loading, and when there is no photo.
  const avatar = usePhoto(profile?.avatar_url ?? null);
  const cover = usePhoto(profile?.cover_url ?? null);

  return { avatar, cover, subjects: profile ? String(profile.subjects.length) : "..." };
}

// the whole card: a glowing edge around a dark inside.
function CardBody({ user, data }: { user: CardPerson; data: CardData }) {
  const { avatar, cover, subjects } = data;
  const isSuspended = user.status === "suspended";

  const look = cardLook(user.id);
  // a suspended account gets a grey card.
  const border = isSuspended ? "from-line via-line to-line" : `${look.border} ${look.glow} shadow-xl`;
  const year = user.academic_year ? `${YEAR_WORDS[user.academic_year] ?? user.academic_year} year` : null;
  // joins the two words with a dot, and leaves out an empty one.
  const study = [user.department, year].filter(Boolean).join(" · ");

  return (
    // the 2px padding shows the color blend behind the dark inside, which looks like a border.
    <div className={`rounded-2xl bg-linear-to-br p-0.5 ${border}`}>
      <div className="flex flex-col items-center rounded-[0.875rem] bg-background p-2 pb-3 text-center">
        <div className={`relative aspect-3/1 w-full overflow-hidden rounded-lg ${isSuspended ? "bg-surface-raised" : `bg-linear-to-r ${look.cover}`}`}>
          {/* the small white dots on the colored strip. */}
          <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.22)_1.3px,transparent_1.8px)] bg-size-[15px_15px]" />
          {/* the cover photo, when there is one, lies on top of the strip and the dots. */}
          {cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt="" className="absolute inset-0 h-full w-full object-cover" />
          )}
        </div>
        {/* the negative margin pulls the circle up over the cover. */}
        <div className={`relative -mt-11 rounded-full bg-linear-to-br p-0.75 ${isSuspended ? "from-line to-line" : look.border}`}>
          <UserAvatar userId={user.id} name={user.name} src={avatar} className="h-20 w-20 border-4 border-background text-2xl" />
        </div>
        <p className="mt-2 max-w-full font-display text-lg font-bold wrap-break-word">{user.name}</p>
        {study && <p className="max-w-full px-2 text-sm wrap-break-word text-muted">{study}</p>}
        {/* the two labels wait until the facts have arrived, so nothing wrong is shown. */}
        {user.status && (
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <span className={`${LABEL} bg-white/10`}>{user.role === "admin" ? "Admin" : "Student"}</span>
            <span className={`${LABEL} ${isSuspended ? "bg-danger/20 text-danger" : "bg-white/10"}`}>{isSuspended ? "Suspended" : "Active"}</span>
          </div>
        )}
        {/* two small facts. a suspended account shows none. */}
        {!isSuspended && (
          <dl className={`mt-3 grid w-full gap-2 ${user.hideJoined ? "grid-cols-1" : "grid-cols-2"}`}>
            {[
              // three dots show while the profile is still on the way.
              ["Subjects", subjects],
              ...(user.hideJoined ? [] : [["Joined", user.created_at ? formatDay(user.created_at) : "..."]]),
            ].map(([label, value]) => (
              // "col-reverse" puts the value on top, while a screen reader still hears the label first.
              <div key={label} className="flex flex-col-reverse rounded-lg border border-line bg-surface/70 px-2 py-2.5">
                <dt className="text-[11px] uppercase tracking-wider text-muted">{label}</dt>
                <dd className="font-display text-sm font-bold">{value}</dd>
              </div>
            ))}
          </dl>
        )}
        <Link
          href={`/users/${user.id}`}
          aria-label={`View profile of ${user.name}`}
          className={`mt-3 w-full rounded-lg bg-linear-to-r px-4 py-2 font-display text-sm font-semibold text-white transition hover:brightness-110 ${isSuspended ? "from-slate-600 to-slate-700" : look.button}`}
        >
          View profile
        </Link>
      </div>
    </div>
  );
}

/**
 * a hook that holds the opening and closing of one card: the timers, the place, and the mouse events.
 * both kinds of name below use it, so they behave the same way.
 */
function useHoverCard() {
  // "null" means the card is closed.
  const [position, setPosition] = useState<Position | null>(null);
  // the circle, used to place the card.
  const anchor = useRef<HTMLSpanElement>(null);
  // the one waiting timer, for opening or for closing.
  const timer = useRef<number | undefined>(undefined);
  // the timer that starts the download.
  const preloadTimer = useRef<number | undefined>(undefined);
  // turns true once the person shows interest in this row.
  const [wanted, setWanted] = useState(false);

  // stops the waiting timer.
  function stopTimer() {
    window.clearTimeout(timer.current);
  }

  // opens the card after the wait.
  function openSoon() {
    stopTimer();
    // starts the download early, so the photos are usually ready when the card opens.
    window.clearTimeout(preloadTimer.current);
    preloadTimer.current = window.setTimeout(() => setWanted(true), PRELOAD_DELAY_MS);
    timer.current = window.setTimeout(() => {
      const box = anchor.current?.getBoundingClientRect();
      if (!box) return;
      // below the person, or above when the window ends first.
      const fitsBelow = box.bottom + GAP + CARD_HEIGHT <= window.innerHeight;
      setPosition({
        // safety net for popups: a "dialog" is drawn above the whole page,
        // so a card inside a popup must be drawn inside that popup to be seen.
        root: anchor.current?.closest("dialog") ?? document.body,
        top: fitsBelow ? box.bottom + GAP : Math.max(GAP, box.top - GAP - CARD_HEIGHT),
        left: Math.max(GAP, Math.min(box.left, window.innerWidth - CARD_WIDTH - GAP)),
      });
    }, OPEN_DELAY_MS);
  }

  // closes the card after a short wait, so the mouse has time to travel onto it.
  function closeSoon() {
    stopTimer();
    window.clearTimeout(preloadTimer.current);
    timer.current = window.setTimeout(() => setPosition(null), CLOSE_DELAY_MS);
  }

  // stops both timers when the row leaves the screen.
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      window.clearTimeout(preloadTimer.current);
    },
    [],
  );

  // while the card is open: the Esc key, a scroll, or a new window size closes it.
  useEffect(() => {
    if (!position) return;
    const close = () => setPosition(null);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [position]);

  // shared by the circle and the name. only a mouse counts, because a finger cannot hover.
  const hover = {
    onPointerEnter: (event: React.PointerEvent) => {
      if (event.pointerType === "mouse") openSoon();
    },
    onPointerLeave: closeSoon,
  };

  return { position, anchor, hover, wanted, openSoon, closeSoon, stopTimer };
}

/**
 * draws the open card at the end of the page (or of the popup), so a scrolling table cannot cut it off.
 */
function FloatingCard({ card, user, data }: { card: ReturnType<typeof useHoverCard>; user: CardPerson; data: CardData }) {
  const { position, stopTimer, closeSoon } = card;
  if (!position) return null;
  return createPortal(
    <div
      style={{ top: position.top, left: position.left, width: CARD_WIDTH }}
      // the card keeps its own looks, even when it is opened from a small grey line of text.
      className="fixed z-50 text-left text-sm font-normal text-foreground"
      onPointerEnter={stopTimer}
      onPointerLeave={closeSoon}
      onFocus={stopTimer}
      onBlur={closeSoon}
    >
      <CardBody user={user} data={data} />
    </div>,
    position.root,
  );
}

/**
 * the name circle, the name, and the email of one person, with a small card on hover.
 * the card opens after half a second on the circle or the name, and also when the name gets keyboard focus.
 * safety: react shows text inside {} as plain text, so a name can never run as code.
 */
export function PersonWithCard({ user }: { user: AdminUser }) {
  const card = useHoverCard();
  const { anchor, hover, openSoon, closeSoon } = card;
  const data = useCardData(user, card.wanted);

  return (
    <div className="flex min-w-0 items-center gap-3">
      <span ref={anchor} className="shrink-0 cursor-pointer" {...hover}>
        <UserAvatar userId={user.id} name={user.name} src={null} className="h-11 w-11 text-sm" />
      </span>
      <div className="min-w-0">
        {/* a name is never underlined. */}
        <p className="font-semibold wrap-break-word">
          <Link href={`/users/${user.id}`} onFocus={openSoon} onBlur={closeSoon} {...hover}>
            {user.name}
          </Link>
        </p>
        <p className="text-xs break-all text-muted">{user.email}</p>
      </div>
      <FloatingCard card={card} user={user} data={data} />
    </div>
  );
}

/**
 * a small name circle and name that open the profile, with the same card on hover.
 * it is for rows that only know an id and a name, such as a group leader or a reporter.
 * the other facts are asked for only when the mouse or the keyboard reaches the name.
 */
export function PersonLink({ person }: { person: NamedItem }) {
  const card = useHoverCard();
  const { anchor, hover, openSoon, closeSoon } = card;

  return (
    // "span" keeps this usable inside a line of text.
    <span className="inline-flex max-w-full items-center gap-2 align-middle">
      <span ref={anchor} className="shrink-0 cursor-pointer" {...hover}>
        <UserAvatar userId={person.id} name={person.name} src={null} className="h-7 w-7 text-[11px]" />
      </span>
      {/* a name is never underlined. */}
      <Link href={`/users/${person.id}`} onFocus={openSoon} onBlur={closeSoon} {...hover}
        className="min-w-0 font-semibold text-foreground wrap-anywhere hover:text-accent">
        {person.name}
      </Link>
      {/* the request starts only after interest, so a long table sends none by itself. */}
      {card.wanted && <LoadedCard card={card} person={person} />}
    </span>
  );
}

/**
 * loads everything about one person from the admin route, then draws the card.
 * safety: this route answers admins only, and it is used on admin pages only.
 */
function LoadedCard({ card, person }: { card: ReturnType<typeof useHoverCard>; person: NamedItem }) {
  // the admin route also answers for a suspended account.
  const { data } = useAdminData<{ data: AdminStudent }>(`/admin/users/${person.id}`);
  const student = data?.data;
  // both stay "null" while loading, and when there is no photo.
  const avatar = usePhoto(student?.avatar_url ?? null);
  const cover = usePhoto(student?.cover_url ?? null);

  return (
    <FloatingCard
      card={card}
      // until the reply arrives, only the id and the name are known.
      user={student ?? person}
      data={{ avatar, cover, subjects: student ? String(student.subjects.length) : "..." }}
    />
  );
}

/**
 * a name inside a sentence, with the same card on hover, for the pages of students.
 * safety: it asks only for the public profile, which every logged-in person may see.
 */
export function StudentNameWithCard({ id, name, className, onClick }: { id: number; name: string; className: string; onClick: () => void }) {
  const card = useHoverCard();
  const { anchor, hover, openSoon, closeSoon } = card;

  return (
    <>
      {/* "pointer-events-auto" lets the name be hovered and clicked inside a row that passes clicks through. */}
      <span ref={anchor} className="pointer-events-auto" {...hover}>
        <Link href={`/users/${id}`} onClick={onClick} onFocus={openSoon} onBlur={closeSoon} className={className}>
          {name}
        </Link>
      </span>
      {card.wanted && <StudentCard card={card} id={id} name={name} />}
    </>
  );
}

// loads the public profile and the two photos, then draws the card.
function StudentCard({ card, id, name }: { card: ReturnType<typeof useHoverCard>; id: number; name: string }) {
  const [profile, setProfile] = useState<PublicProfile | null>(null);

  useEffect(() => {
    let ignore = false;
    getPublicProfile(String(id))
      .then((result) => {
        if (!ignore) setProfile(result);
      })
      // a failure is not shown. the card still shows the name.
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [id]);

  const avatar = usePhoto(profile?.avatar_url ?? null);
  const cover = usePhoto(profile?.cover_url ?? null);

  return (
    <FloatingCard
      card={card}
      user={{ ...(profile ?? { id, name }), hideJoined: true }}
      data={{ avatar, cover, subjects: profile ? String(profile.subjects.length) : "..." }}
    />
  );
}
