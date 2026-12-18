// borrows the "Metadata" type, so typescript can check the tab title below.
import type { Metadata } from "next";
// borrows the Image component from next.js. it makes smaller copies of each photo for each screen size,
// compresses them, and loads them only when the student scrolls near them (lazy loading is its default).
import Image from "next/image";
// borrows the buttons that change with the login state.
import { LandingActions } from "@/components/landing-actions";
// borrows the shared button classes, for the pictures of buttons on the sample cards.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows the scroll reveal wrapper, which fades and slides each section into place when it scrolls into view.
import { Reveal } from "@/components/ui/reveal";

// the tab title for the home page.
// "absolute" skips the "%s · StudyCircle" template from the root layout, because the name is already in this title.
export const metadata: Metadata = {
  title: { absolute: "StudyCircle: find your study group" },
};

// the three steps of "How it works", written once as data and drawn with .map below.
// they describe only real features from the mvp plan, with no made-up numbers.
const STEPS = [
  {
    title: "Search",
    text: "Filter study groups by subject, level, exam date, and online or in person.",
  },
  {
    title: "Join",
    text: "Send a short request. The group leader reads it and approves you.",
  },
  {
    title: "Study together",
    text: "Plan sessions, share posts, and keep each other on track until the exam.",
  },
];

// the three benefits in the "Why StudyCircle" section. each one is a real feature from the mvp plan.
const BENEFITS = [
  "Find groups by subject, level, and exam date",
  "Only members the leader approves can join",
  "Sessions, posts, and members in one place",
];

// the two ways a group can meet, for the "Study your way" section.
// "chip" uses the same words as the group search filter later (online and in person), so students learn them once.
// "chipClasses" gives each chip its own color: violet for in person, cyan for online (the same cyan as the sample card).
// the class names are written in full, because tailwind finds classes by reading the files.
// alt describes each photo for screen readers.
const MODES = [
  {
    chip: "In person",
    chipClasses: "border-primary/40 bg-primary/10 text-foreground",
    title: "Meet on campus",
    text: "Join a group that meets in the library or a study room near you.",
    image: "/images/landing-in-person.png",
    alt: "Three students studying at a long table in a university library in the evening",
  },
  {
    chip: "Online",
    chipClasses: "border-accent/40 bg-accent/10 text-accent",
    title: "Study from anywhere",
    text: "Join a group that meets online, from your dorm or your home.",
    image: "/images/landing-online.png",
    alt: "A student with headphones waving at a laptop during a video call study session",
  },
];

// the four leader tools in the "For group leaders" section. each one is already built in the backend.
const LEADER_TOOLS = [
  "Create a group with a subject, an exam date, and a size limit",
  "Approve or reject join requests, with a short reason",
  "Plan study sessions and see who will attend",
  "Hand over leadership to another member when needed",
];

// the questions and answers in the FAQ. every answer matches a rule that the backend already checks,
// so the page promises only what the app really does.
const FAQS = [
  {
    question: "Is StudyCircle free?",
    answer:
      "Yes. Creating an account, joining groups, and starting your own group are all free.",
  },
  {
    question: "Who can join a group?",
    answer:
      "Any student with an account can send a join request with a short message. The group leader reads it and approves or rejects it. A full group cannot take new members.",
  },
  {
    question: "Will other students see my email?",
    answer:
      "No. Other students see only your name, department, year of study, short bio, and subjects. Your email stays private.",
  },
  {
    question: "Can I leave a group?",
    answer:
      "Yes, at any time. You can also send a new join request later if you want to come back.",
  },
  {
    question: "What happens if the group leader leaves?",
    answer:
      "The member who has been in the group the longest becomes the new leader at once, so the group always has a leader.",
  },
  {
    question: "Can a group meet both online and in person?",
    answer:
      "Each group picks one mode: online or in person. An in-person group always shows where it meets, so you know before you join.",
  },
];

// the small rounded "chip" look for the facts on the sample card. written once, so every chip matches.
const CHIP_CLASSES =
  "rounded-full border border-line bg-surface-raised px-3 py-1 text-xs font-medium text-foreground";

// the small check circle used in the benefit and leader lists. written once, so both lists match.
// shrink-0 stops the circle from getting squeezed when the text is long. mt-0.5 lines it up with the first text line.
const CHECK_CLASSES =
  "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/15 text-xs font-bold text-accent";

// how wide the photos show, for next.js to pick the right copy:
// about 560px once the page column reaches its full width (1152px), half the screen from 768px, and the full screen on phones.
const PHOTO_SIZES = "(min-width: 1152px) 560px, (min-width: 768px) 50vw, 100vw";

// the wait between cards in a group, in milliseconds, so they appear one after another.
const STAGGER_MS = 120;

/**
 * the public landing page at /. it tells a new student what StudyCircle is and leads them to sign up.
 * a server component, so the page arrives as ready html and loads fast. only the buttons and the reveal wrappers run in the browser.
 * the page has no data to load, so it needs no loading, empty, or error state.
 */
export default function HomePage() {
  return (
    // the page column: centered, limited in width, with large space between the seven sections.
    // overflow-x-clip cuts anything that sticks out sideways (the glows, or a section sliding in from the side),
    // so the page never gets a sideways scrollbar. "clip" is used instead of "hidden" because it keeps the sticky header working.
    <div className="mx-auto flex max-w-6xl flex-col gap-24 overflow-x-clip px-4 py-16 sm:px-6 sm:py-24">
      {/* the hero: one column on phones, two columns from 768px wide (md:grid-cols-2).
          no reveal here: the first view must be there at once. */}
      <section
        aria-labelledby="hero-title"
        className="grid items-center gap-12 md:grid-cols-2"
      >
        {/* the left column: the promise and the buttons. */}
        <div className="flex flex-col items-start gap-6">
          {/* the badge: who the site is for, with a small cyan dot as a neon touch. */}
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/70 px-3 py-1 text-xs font-semibold text-foreground">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-accent"
            />
            For university students
          </p>

          {/* the only h1 on the page: the main promise.
              the text size grows with the screen (sm:, lg:), so it stays big but never too wide on a phone.
              "study group" gets the violet-to-cyan gradient, the same touch as the logo. */}
          <h1
            id="hero-title"
            className="font-display text-4xl font-bold leading-tight tracking-tight text-foreground sm:text-5xl lg:text-6xl"
          >
            Find your{" "}
            <span className="bg-linear-to-r from-primary to-accent bg-clip-text text-transparent">
              study group
            </span>{" "}
            in minutes
          </h1>

          {/* max-w-xl keeps the line short enough to read easily. */}
          <p className="max-w-xl text-lg text-muted">
            Search groups by subject, level, exam date, and mode, then join with
            one request.
          </p>

          <LandingActions placement="hero" />
        </div>

        {/* the right column: a sample group card that shows what a real group looks like.
            <figure> with <figcaption> tells screen readers that this is an example, not real data.
            "relative" lets the soft glow behind the card sit in the same place. */}
        <figure className="relative mx-auto w-full max-w-md">
          {/* the soft violet and cyan light behind the card. blur-2xl spreads it like a glow.
              aria-hidden, because it is only decoration. */}
          <div
            aria-hidden="true"
            className="absolute -inset-4 rounded-3xl bg-linear-to-br from-primary/30 to-accent/20 blur-2xl"
          />

          {/* the card itself: clearly rounded corners, a border, the card color, and the violet glow.
              "relative" puts it above the glow light. */}
          <div className="relative flex flex-col gap-5 rounded-2xl border border-line bg-surface p-6 shadow-glow">
            {/* the top row: the "Example" label on the left and the mode chip on the right. */}
            <div className="flex items-center justify-between gap-3">
              {/* a small label, so nobody thinks this is a real group they can join here. */}
              <span className="rounded-full bg-surface-raised px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted">
                Example
              </span>
              {/* the mode chip in cyan, the neon accent. cyan text on the dark card is easy to read. */}
              <span className="rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
                Online
              </span>
            </div>

            {/* h2, because the page h1 is above. */}
            <h2 className="font-display text-xl font-semibold text-foreground">
              Data Structures exam prep
            </h2>

            {/* the chips: subject and level. a list, because they are a group of short facts. */}
            <ul className="flex flex-wrap gap-2">
              <li className={CHIP_CLASSES}>Data Structures</li>
              <li className={CHIP_CLASSES}>Intermediate</li>
            </ul>

            {/* the two facts students care about most, inside a small inner box with a divider line between them. */}
            <div className="grid grid-cols-2 divide-x divide-line rounded-xl border border-line bg-background/60">
              <div className="flex flex-col gap-0.5 px-4 py-3">
                <span className="text-xs text-muted">Exam</span>
                <span className="font-display text-sm font-semibold text-foreground">
                  In 12 days
                </span>
              </div>
              <div className="flex flex-col gap-0.5 px-4 py-3">
                <span className="text-xs text-muted">Seats</span>
                <span className="font-display text-sm font-semibold text-accent">
                  3 left
                </span>
              </div>
            </div>

            {/* the join "button" is only a picture of a button (a <span>, not a <button>),
                because this card is an example and pressing it should do nothing.
                cursor-default and select-none stop it from acting like a link or a button. */}
            <span
              className={`${buttonStyles({ variant: "primary" })} w-full cursor-default select-none`}
            >
              Request to join
            </span>
          </div>

          <figcaption className="relative mt-4 text-center text-xs text-muted">
            An example of a study group card.
          </figcaption>
        </figure>
      </section>

      {/* how it works: three cards in a row from 768px wide, stacked on phones. */}
      <section
        id="how-it-works"
        aria-labelledby="steps-title"
        className="flex scroll-mt-28 flex-col gap-10"
      >
        <Reveal>
          <div className="flex flex-col items-center gap-3 text-center">
            <h2
              id="steps-title"
              className="font-display text-3xl font-bold tracking-tight text-foreground"
            >
              How it works
            </h2>
            <p className="max-w-lg text-muted">
              From searching to studying together, in three simple steps.
            </p>
          </div>
        </Reveal>

        {/* <ol> is an ordered list: the steps happen in this order, and screen readers say "1 of 3". */}
        <ol className="grid gap-5 md:grid-cols-3">
          {/* index + 1 gives the step number (1, 2, 3), because lists start counting at 0.
              index * STAGGER_MS gives each card a longer wait (0, 120, 240 ms), so they appear one after another. */}
          {STEPS.map((step, index) => (
            <li key={step.title}>
              {/* h-full makes the wrapper and the card fill the grid cell, so all three cards are the same height. */}
              <Reveal delay={index * STAGGER_MS} className="h-full">
                {/* the step card: rounded, bordered, and a soft glow with a violet border when the mouse is over it.
                    the hover lives on this inner card, so its quick 0.2 second change is separate from the slow reveal movement. */}
                <div className="flex h-full flex-col gap-4 rounded-2xl border border-line bg-surface/70 p-6 transition duration-200 hover:border-primary/60 hover:shadow-glow">
                  {/* the number in a gradient square. decoration only, because <ol> already tells screen readers the order. */}
                  <span
                    aria-hidden="true"
                    className="flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br from-primary-strong to-electric font-display text-base font-bold text-white"
                  >
                    {index + 1}
                  </span>
                  <div className="flex flex-col gap-2">
                    <h3 className="font-display text-lg font-semibold text-foreground">
                      {step.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted">
                      {step.text}
                    </p>
                  </div>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      {/* why studycircle: the real problem first, then the answer.
          one column on phones (the image on top), two columns from 768px wide (the image on the left).
          the photo slides in from the left and the text from the right, so the two halves meet in the middle. */}
      <section
        aria-labelledby="why-title"
        className="grid items-center gap-12 md:grid-cols-2"
      >
        <Reveal from="left">
          {/* the photo with a soft glow behind it. "relative" lets the glow sit in the same place. */}
          <div className="relative">
            {/* the soft violet and cyan light behind the photo, the same as behind the sample card.
                aria-hidden, because it is only decoration. */}
            <div
              aria-hidden="true"
              className="absolute -inset-4 rounded-3xl bg-linear-to-tr from-primary/25 to-accent/15 blur-2xl"
            />
            {/* the frame: clearly rounded corners and a thin border.
                overflow-hidden cuts the photo's corners so they follow the rounded frame. */}
            <div className="relative overflow-hidden rounded-2xl border border-line shadow-glow">
              {/* width and height give the shape of the file (2368 x 1776, so 4:3), which keeps the space reserved
                  and stops the page from jumping while the photo loads. h-auto w-full fills the frame at the right height. */}
              <Image
                src="/images/landing-studying-together.png"
                alt="Four students studying together around a table in the evening"
                width={2368}
                height={1776}
                sizes={PHOTO_SIZES}
                className="h-auto w-full"
              />
            </div>
          </div>
        </Reveal>

        {/* the text column. the small delay lets the photo start first. */}
        <Reveal from="right" delay={STAGGER_MS}>
          <div className="flex flex-col gap-5">
            {/* the small label above the title, in cyan capitals, so the section is easy to spot while scrolling. */}
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">
              Why StudyCircle
            </p>
            <h2
              id="why-title"
              className="font-display text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl"
            >
              Study groups, without the messy group chats
            </h2>
            <p className="max-w-xl text-muted">
              Social media groups get lost in feeds, fill up with strangers, and
              forget the exam date. StudyCircle keeps every study group in one
              clear place.
            </p>

            {/* the benefits: a list, because they are separate points of the same kind. */}
            <ul className="flex flex-col gap-3">
              {BENEFITS.map((benefit) => (
                <li key={benefit} className="flex items-start gap-3">
                  {/* the check mark in a small cyan circle. decoration only, so aria-hidden tells screen readers to skip it. */}
                  <span aria-hidden="true" className={CHECK_CLASSES}>
                    ✓
                  </span>
                  <span className="text-foreground">{benefit}</span>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </section>

      {/* study your way: the two ways a group can meet, as two cards with a photo on top. */}
      <section aria-labelledby="modes-title" className="flex flex-col gap-10">
        <Reveal>
          <div className="flex flex-col items-center gap-3 text-center">
            <h2
              id="modes-title"
              className="font-display text-3xl font-bold tracking-tight text-foreground"
            >
              Study your way
            </h2>
            <p className="max-w-lg text-muted">
              Every group is online or in person, so you can pick what fits your
              day.
            </p>
          </div>
        </Reveal>

        {/* two cards side by side from 768px wide, stacked on phones. */}
        <ul className="grid gap-5 md:grid-cols-2">
          {MODES.map((mode, index) => (
            <li key={mode.chip}>
              <Reveal delay={index * STAGGER_MS} className="h-full">
                {/* the card: rounded, bordered, and a violet border with a glow when the mouse is over it.
                    overflow-hidden cuts the photo's top corners so they follow the card's rounded corners.
                    "group" lets the photo inside react when the mouse is anywhere over the card. */}
                <div className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface/70 transition duration-200 hover:border-primary/60 hover:shadow-glow">
                  {/* the photo box. overflow-hidden keeps the zoomed photo inside the box. */}
                  <div className="overflow-hidden">
                    {/* the photo zooms in a little (scale-105) when the mouse is over the card, which makes the card feel alive.
                        motion-reduce:transform-none turns the zoom off for people who turned off animations on their computer. */}
                    <Image
                      src={mode.image}
                      alt={mode.alt}
                      width={2368}
                      height={1776}
                      sizes={PHOTO_SIZES}
                      className="h-auto w-full transition duration-500 group-hover:scale-105 motion-reduce:transform-none"
                    />
                  </div>

                  {/* the card text: the chip, the title, and one line. */}
                  <div className="flex flex-col items-start gap-3 p-6">
                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-semibold ${mode.chipClasses}`}
                    >
                      {mode.chip}
                    </span>
                    <h3 className="font-display text-xl font-semibold text-foreground">
                      {mode.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted">
                      {mode.text}
                    </p>
                  </div>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      </section>

      {/* for group leaders: the second kind of user. the text sits on the left and a sample leader panel on the right,
          the opposite of the "Why StudyCircle" section above, so the page keeps its zigzag rhythm.
          one column on phones (the text first), two columns from 768px wide. */}
      <section
        id="leaders"
        aria-labelledby="leaders-title"
        className="grid scroll-mt-28 items-center gap-12 md:grid-cols-2"
      >
        {/* the text column slides in from the left. */}
        <Reveal from="left">
          <div className="flex flex-col gap-5">
            {/* the small label above the title, in cyan capitals, like the "Why StudyCircle" label. */}
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">
              For group leaders
            </p>
            <h2
              id="leaders-title"
              className="font-display text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl"
            >
              Run your group without the chaos
            </h2>
            <p className="max-w-xl text-muted">
              Start a group for your course, choose who joins, and keep every
              session in one place.
            </p>

            {/* the leader tools: a list, because they are separate points of the same kind.
                the check circles match the benefits in the "Why StudyCircle" section. */}
            <ul className="flex flex-col gap-3">
              {LEADER_TOOLS.map((tool) => (
                <li key={tool} className="flex items-start gap-3">
                  <span aria-hidden="true" className={CHECK_CLASSES}>
                    ✓
                  </span>
                  <span className="text-foreground">{tool}</span>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>

        {/* the sample leader panel slides in from the right, a moment after the text. */}
        <Reveal from="right" delay={STAGGER_MS}>
          {/* <figure> with <figcaption> tells screen readers that this is an example, not real data. */}
          <figure className="relative mx-auto w-full max-w-md">
            {/* the soft violet and cyan light behind the panel. aria-hidden, because it is only decoration. */}
            <div
              aria-hidden="true"
              className="absolute -inset-4 rounded-3xl bg-linear-to-bl from-primary/30 to-accent/15 blur-2xl"
            />

            {/* the panel: the same rounded, bordered, glowing card as the sample group card in the hero. */}
            <div className="relative flex flex-col gap-5 rounded-2xl border border-line bg-surface p-6 shadow-glow">
              {/* the top row: the "Example" label and the group name. */}
              <div className="flex items-center justify-between gap-3">
                <span className="rounded-full bg-surface-raised px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Example
                </span>
                <span className="text-xs font-medium text-muted">
                  Data Structures exam prep
                </span>
              </div>

              {/* the pending requests. h3, because the section title above is an h2. */}
              <div className="flex flex-col gap-3">
                <h3 className="font-display text-base font-semibold text-foreground">
                  2 pending requests
                </h3>

                {/* one request: the student's initial, name, department and year, the message, and the two buttons.
                    the names are made up, and the panel is labelled "Example". */}
                <div className="flex flex-col gap-3 rounded-xl border border-line bg-background/60 p-4">
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-primary-strong to-electric font-display text-sm font-bold text-white"
                    >
                      N
                    </span>
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-foreground">
                        Nusrat J.
                      </span>
                      <span className="text-xs text-muted">CSE · Year 2</span>
                    </div>
                  </div>
                  <p className="text-sm text-muted">
                    &ldquo;I need help with trees and graphs before the
                    exam.&rdquo;
                  </p>
                  {/* the two "buttons" are only pictures of buttons (<span>, not <button>),
                      because this panel is an example and pressing them should do nothing. */}
                  <div className="flex gap-2">
                    <span
                      className={`${buttonStyles({ variant: "primary", size: "sm" })} cursor-default select-none`}
                    >
                      Approve
                    </span>
                    <span
                      className={`${buttonStyles({ variant: "outline", size: "sm" })} cursor-default select-none`}
                    >
                      Reject
                    </span>
                  </div>
                </div>

                {/* the second request, shown smaller, so the panel does not get too tall. */}
                <div className="flex items-center gap-3 rounded-xl border border-line bg-background/60 px-4 py-3">
                  <span
                    aria-hidden="true"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-raised font-display text-sm font-bold text-foreground"
                  >
                    T
                  </span>
                  <div className="flex flex-col">
                    <span className="text-sm font-medium text-foreground">
                      Tanvir A.
                    </span>
                    <span className="text-xs text-muted">EEE · Year 1</span>
                  </div>
                </div>
              </div>

              {/* the next session, inside a small box with a divider, like the facts box on the sample group card. */}
              <div className="grid grid-cols-2 divide-x divide-line rounded-xl border border-line bg-background/60">
                <div className="flex flex-col gap-0.5 px-4 py-3">
                  <span className="text-xs text-muted">Next session</span>
                  <span className="font-display text-sm font-semibold text-foreground">
                    Sun, 6:00 PM
                  </span>
                </div>
                <div className="flex flex-col gap-0.5 px-4 py-3">
                  <span className="text-xs text-muted">Attending</span>
                  <span className="font-display text-sm font-semibold text-accent">
                    4 members
                  </span>
                </div>
              </div>
            </div>

            <figcaption className="relative mt-4 text-center text-xs text-muted">
              An example of what a group leader sees.
            </figcaption>
          </figure>
        </Reveal>
      </section>

      {/* the faq: the questions that stop a new student from signing up, each with a short answer.
          the list is narrower (max-w-3xl) than the page, because long lines are harder to read. */}
      <section
        id="faq"
        aria-labelledby="faq-title"
        className="mx-auto flex w-full max-w-3xl scroll-mt-28 flex-col gap-10"
      >
        <Reveal>
          <div className="flex flex-col items-center gap-3 text-center">
            <h2
              id="faq-title"
              className="font-display text-3xl font-bold tracking-tight text-foreground"
            >
              Questions students ask
            </h2>
            <p className="max-w-lg text-muted">
              Quick answers before you sign up.
            </p>
          </div>
        </Reveal>

        {/* the whole list appears as one block, a moment after the title. */}
        <Reveal delay={STAGGER_MS}>
          <div className="flex flex-col gap-3">
            {FAQS.map((faq) => (
              // <details> is a built-in html box that opens and closes by itself, with no javascript.
              // it works with the keyboard too: Tab reaches the question, and Enter or Space opens it.
              // "group" lets the arrow inside turn when the box is open (group-open:).
              // the card: rounded, bordered, and a violet border while it is open (open:).
              <details
                key={faq.question}
                className="group rounded-2xl border border-line bg-surface/70 transition duration-200 open:border-primary/60 hover:border-primary/40"
              >
                {/* <summary> is the clickable question line.
                    list-none and the [&::-webkit-details-marker]:hidden class remove the browser's own small triangle,
                    because the custom arrow on the right replaces it. */}
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-4 font-display text-base font-semibold text-foreground [&::-webkit-details-marker]:hidden">
                  {faq.question}
                  {/* the arrow turns upside down (rotate-180) while the box is open.
                      aria-hidden, because screen readers already say whether the box is open or closed. */}
                  <span
                    aria-hidden="true"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-raised text-sm text-muted transition duration-200 group-open:rotate-180 group-open:text-accent"
                  >
                    ▾
                  </span>
                </summary>
                {/* the answer shows only while the box is open. */}
                <p className="px-5 pb-5 text-sm leading-relaxed text-muted">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </Reveal>
      </section>

      {/* the final band: a last push for visitors who scrolled down to read before deciding.
          a large rounded card with a violet-to-blue tint and the violet glow, so it stands out from the page. */}
      <Reveal>
        <section
          aria-labelledby="final-title"
          className="flex flex-col items-center gap-5 rounded-3xl border border-primary/30 bg-linear-to-br from-primary-strong/25 via-surface to-electric/20 px-6 py-14 text-center shadow-glow"
        >
          <h2
            id="final-title"
            className="font-display text-3xl font-bold tracking-tight text-foreground"
          >
            Ready to study with others?
          </h2>
          <p className="max-w-md text-muted">
            Create a free account, find a group for your next exam, or start
            your own.
          </p>
          <LandingActions placement="final" />
        </section>
      </Reveal>
    </div>
  );
}
