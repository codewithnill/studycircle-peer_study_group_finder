// this file has no imports. it only draws text.

// the props: the page title and one short line of help.
type AdminPageTitleProps = {
  title: string;
  note: string;
};

/**
 * the top of every admin page: the small "admin" label, the title, and the help line.
 */
export function AdminPageTitle({ title, note }: AdminPageTitleProps) {
  return (
    <header className="flex flex-col gap-1">
      <p className="text-xs font-semibold uppercase tracking-wider text-accent">Admin</p>
      {/* one h1 per page, so screen readers know what the page is about. */}
      <h1 className="font-display text-3xl font-bold tracking-tight">{title}</h1>
      <p className="text-muted">{note}</p>
    </header>
  );
}
