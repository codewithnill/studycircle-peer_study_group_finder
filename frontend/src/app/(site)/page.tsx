// borrows the "Metadata" type, so typescript can check the tab title below.
import type { Metadata } from "next";
// borrows the Image component from next.js. it makes smaller copies of each photo for each screen size,
// compresses them, and loads them only when the student scrolls near them (lazy loading is its default).
import Image from "next/image";
// borrows the buttons that change with the login state.
import { FinalBandText, LandingActions } from "@/components/landing-actions";
// borrows the two example cards: the group card at the top, and the leader card further down.
import { LeaderDemoCard } from "@/components/landing/demo-cards";
import { GroupDemoCard } from "@/components/landing/group-demo-card";
// borrows the "Contact us" section with its form.
import { ContactSection } from "@/components/contact/contact-section";
// borrows the scroll reveal wrapper, which fades and slides each section into place when it scrolls into view.
import { Reveal } from "@/components/ui/reveal";
// borrows the card with a drawing in its corner, used by "How it works" and "Features".
// "type" borrows only the names of the drawings and colors, for typescript checks.
import {
  PatternCard,
  type CardPattern,
  type CardTone,
} from "@/components/landing/pattern-card";
// borrows the shared drawn tick, so every tick looks the same.
import { CheckIcon, ChevronDownIcon } from "@/components/ui/icons";

// the tab title for the home page.
// "absolute" skips the "%s · StudyCircle" template from the root layout, because the name is already in this title.
export const metadata: Metadata = {
  title: { absolute: "StudyCircle: find your study group" },
};

// what one card of "How it works" or "Features" holds.
type LandingCard = {
  title: string;
  pattern: CardPattern;
  tone: CardTone;
  text: string;
};

// the three steps of "How it works", written once as data and drawn with .map below.
// they describe only real features from the mvp plan, with no made-up numbers.
const STEPS: LandingCard[] = [
  {
    title: "Search",
    pattern: "search",
    tone: "violet",
    text: "Filter study groups by subject, level, exam date, and online or in person.",
  },
  {
    title: "Join",
    pattern: "join",
    tone: "cyan",
    text: "Send your request, with answers if the leader asks questions.",
  },
  {
    title: "Study together",
    pattern: "together",
    tone: "amber",
    text: "Plan sessions, share posts, and keep each other on track until the exam.",
  },
];

// the six feature cards. each one describes a part of the app, and has its own drawing and color.
// note: every card must describe a part of the app that works.
const FEATURES: LandingCard[] = [
  {
    title: "Smart search",
    pattern: "rings",
    tone: "violet",
    text: "Search by title, topic, or place. Filter by subject, level, exam date, and mode, then sort.",
  },
  {
    title: "Join requests",
    pattern: "dots",
    tone: "cyan",
    text: "Send a request and answer the leader's questions, if the group has any. A rejection comes with a reason.",
  },
  {
    title: "Study sessions",
    pattern: "squares",
    tone: "amber",
    text: "Plan sessions and mark who will attend. Leaders download attendance, and members leave anonymous reviews.",
  },
  {
    title: "Group posts",
    pattern: "stripes",
    tone: "cyan",
    text: "Share notes and updates inside the group. Leaders can pin important posts and let members post too.",
  },
  {
    title: "Notifications",
    pattern: "ripple",
    tone: "amber",
    text: "A bell tells you about requests, sessions, cancellations, posts, group changes, and reviewed reports.",
  },
  {
    title: "Group chat and files",
    pattern: "waves",
    tone: "violet",
    text: "Chat in real time and share study files. Pin, mute, and search chats, and see what is unread.",
  },
];

// the three benefits in the "Why StudyCircle" section. each one is a real feature from the mvp plan.
const BENEFITS = [
  "Find groups by subject, level, and exam date",
  "Only members the leader approves can join",
  "Sessions, posts, chat, and files in one place",
];

// the two ways a group can meet, for the "Study your way" section.
// "chip" uses the same words as the group search filter later (online and in person), so students learn them once.
// "chipClasses" gives each chip its own color: violet for in person, cyan for online (the same cyan as the group card).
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

// the five leader tools in the "For group leaders" section. each one is already built in the backend.
const LEADER_TOOLS = [
  "Create a group with a subject, an exam date, and a size limit",
  "Approve requests, or reject them with a short reason",
  "Plan study sessions and see who will attend",
  "Hand over leadership to another member when needed",
  "Ask join questions, remove members, and download attendance",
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
      "Any student with an account can send a join request. Some groups ask a few questions first. The leader then approves or rejects it. A full group cannot take new members.",
  },
  {
    question: "Will other students see my email?",
    answer:
      "No. Other students see only your name, profile photo, cover photo, department, year of study, short bio, and subjects. Your email stays private.",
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
      "A group has a main mode, but each session can be online or in person. An in-person one shows where it meets.",
  },
];

// the tools the app is built with, shown as small chips in the about section. they match the setup documents.
const TECH_STACK = [
  "Next.js",
  "React",
  "TypeScript",
  "Tailwind CSS",
  "NestJS",
  "PostgreSQL",
  "Prisma",
  "Socket.IO",
  "Jest",
];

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
    // the page column: centered, limited in width, with large space between the sections.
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

          {/* the example group card. */}
          <GroupDemoCard />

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
          {/* index * STAGGER_MS gives each card a longer wait (0, 120, 240 ms), so they appear one after another. */}
          {STEPS.map((step, index) => (
            <li key={step.title}>
              {/* h-full makes the wrapper and the card fill the grid cell, so all three cards are the same height. */}
              <Reveal delay={index * STAGGER_MS} className="h-full">
                {/* the step card. its drawing tells the step: find a group, join it, then study together. */}
                <PatternCard {...step} />
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      {/* features: what the app can do, as six cards.
          id="features" is the target of the "Features" link in the header and the footer.
          scroll-mt-28 keeps the title below the sticky header after a jump. */}
      <section
        id="features"
        aria-labelledby="features-title"
        className="flex scroll-mt-28 flex-col gap-10"
      >
        <Reveal>
          <div className="flex flex-col items-center gap-3 text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">
              Features
            </p>
            <h2
              id="features-title"
              className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl"
            >
              Everything a study group needs
            </h2>
            <p className="max-w-lg text-muted">
              From finding a group to the last session before the exam.
            </p>
          </div>
        </Reveal>

        {/* one column on phones, two from 640px (sm:), and three from 1024px (lg:). */}
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, index) => (
            <li key={feature.title}>
              {/* index % 3 gives 0, 1, 2, 0, 1, 2, so each row of three cards appears one after another,
                  instead of the sixth card waiting a long time. */}
              <Reveal delay={(index % 3) * STAGGER_MS} className="h-full">
                {/* the feature card: the same card as the steps, with a drawing of its own. */}
                <PatternCard {...feature} />
              </Reveal>
            </li>
          ))}
        </ul>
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
                    <CheckIcon className="h-3 w-3" />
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
                    <CheckIcon className="h-3 w-3" />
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

            {/* the example leader card. */}
            <LeaderDemoCard />

            <figcaption className="relative mt-4 text-center text-xs text-muted">
              An example of what a group leader sees.
            </figcaption>
          </figure>
        </Reveal>
      </section>

      {/* about: what StudyCircle is and who builds it.
          id="about" is the target of the "About" link in the header and the footer.
          scroll-mt-28 keeps the title below the sticky header after a jump.
          one column on phones (the text first), two from 768px wide: the story on the left, the team card on the right. */}
      <section
        id="about"
        aria-labelledby="about-title"
        className="grid scroll-mt-28 items-center gap-12 md:grid-cols-2"
      >
        {/* the story: the label, the title, and the one paragraph. */}
        <Reveal from="left">
          <div className="flex flex-col gap-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">
              About
            </p>
            {/* "StudyCircle" gets the violet-to-cyan gradient, like the page title. */}
            <h2
              id="about-title"
              className="font-display text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl"
            >
              About{" "}
              <span className="bg-linear-to-r from-primary to-accent bg-clip-text text-transparent">
                StudyCircle
              </span>
            </h2>
            <p className="leading-relaxed text-muted">
              StudyCircle is a platform that helps university students find
              study partners, join study groups, and keep their group on track
              until the exam. It started from a problem many students know well:
              study groups formed in busy social media chats get lost in the
              feed, fill up with people who never show up, and forget the exam
              date. StudyCircle brings every group into one clear place, where
              each group has a subject, a level, an exam date, and a leader who
              approves every member, and where sessions, posts, chats, and files stay
              inside the group, with no public feed and no email shown to other
              students. It is built by Team Syntax Slayers with Next.js, NestJS,
              PostgreSQL, and Prisma, so that first-year students, students in
              large courses, and group leaders can spend less time searching and
              more time studying together.
            </p>
          </div>
        </Reveal>

        {/* the team card slides in from the right, a moment after the story. */}
        <Reveal from="right" delay={STAGGER_MS}>
          {/* the card: rounded, bordered, and the soft violet glow, like the other sample cards. */}
          <div className="flex flex-col items-center gap-6 rounded-2xl border border-line bg-surface p-8 text-center shadow-glow">
            {/* the logo frame: a rounded square with a thin border.
                the file is 1599 x 1599 (square). width and height give the size shown on screen (112 x 112),
                and next.js makes small copies of the big file for it. it loads lazily, because it is low on the page. */}
            <div className="rounded-2xl border border-line bg-surface-raised p-3">
              <Image
                src="/logos/syntax-slayers-logo.jpeg"
                alt="Team Syntax Slayers logo"
                width={112}
                height={112}
                className="h-28 w-28 rounded-xl"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <h3 className="font-display text-xl font-bold tracking-tight text-foreground">
                Team Syntax Slayers
              </h3>
              <p className="text-sm text-muted">The team behind StudyCircle.</p>
            </div>

            {/* the tools, as small chips. a list, because they are a group of short items of the same kind. */}
            <div className="flex flex-col items-center gap-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                Built with
              </h4>
              <ul className="flex flex-wrap justify-center gap-2">
                {TECH_STACK.map((tool) => (
                  <li
                    key={tool}
                    className="rounded-full border border-line bg-surface-raised px-3 py-1 text-xs font-medium text-foreground"
                  >
                    {tool}
                  </li>
                ))}
              </ul>
            </div>
          </div>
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
                    <ChevronDownIcon className="h-4 w-4" />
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

      {/* contact us: a message form for visitors and students. the admin does not see it. */}
      <ContactSection />

      {/* the final band: a last push for visitors who scrolled down to read before deciding.
          a large rounded card with a violet-to-blue tint and the violet glow, so it stands out from the page. */}
      <Reveal>
        <section
          aria-labelledby="final-title"
          className="flex flex-col items-center gap-5 rounded-3xl border border-primary/30 bg-linear-to-br from-primary-strong/25 via-surface to-electric/20 px-6 py-14 text-center shadow-glow"
        >
          {/* the words change with the login state. */}
          <FinalBandText />
          <LandingActions placement="final" />
        </section>
      </Reveal>
    </div>
  );
}
