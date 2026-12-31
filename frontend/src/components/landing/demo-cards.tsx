// borrows the shared flat button classes, for the pictures of buttons on the example cards.
import { flatButtonStyles } from "@/components/ui/button-styles";
// borrows the shared tick and cross drawings.
import { CheckIcon, CloseIcon } from "@/components/ui/icons";

// the example leader card of the landing page. it looks like the real app.
// nothing here can be pressed: every "button" is only a picture of a button (a <span>, not a <button>).
// the people and the group are made up.

// the shape of the card: rounded, bordered, and a soft violet glow. "relative" keeps the card above the glow light.
const CARD = "relative flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 shadow-glow sm:p-6";

// the three questions and answers of the example request.
const ANSWERS = [
  { question: "Which topic do you need most?", answer: "Trees and graphs. I know the basics, but I want to practise harder problems with others." },
  { question: "Can you join on Sunday evenings?", answer: "Yes, I am free every Sunday after 6 PM, and I can also join on some weekdays if needed." },
  { question: "How much time can you give each week?", answer: "About four hours. Two for the group sessions, and two to practise problems on my own." },
];

// the example leader card: one waiting request with its answers.
export function LeaderDemoCard() {
  return (
    <div className={CARD}>
      {/* the group name, and a chip that says whose view this is. */}
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-medium text-muted">Data Structures exam prep</span>
        <span className="rounded-lg border border-violet-300/40 bg-violet-300/10 px-2.5 py-1 text-xs font-semibold text-violet-300">
          Leader view
        </span>
      </div>

      {/* h3, because the section title above is an h2. */}
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-lg font-semibold text-foreground">Join requests</h3>
        {/* the amber chip that counts the waiting students. */}
        <span className="rounded-lg border border-amber-400/40 bg-amber-400/10 px-2.5 py-1 text-xs font-semibold text-amber-400">
          2 waiting
        </span>
      </div>

      {/* one request: who asks, the answers, and the two buttons. */}
      <div className="flex flex-col gap-3 rounded-xl border border-line bg-background/60 p-4">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-cyan-600 to-electric font-display text-sm font-bold text-white">
            S
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="font-display text-sm font-semibold text-foreground">Samiha Chowdhury</span>
            <span className="text-xs text-muted">CSE · Year 2</span>
          </div>
          <span className="text-xs text-muted">Today</span>
        </div>

        {/* <dl> is a list of pairs: each question (<dt>) with its answer (<dd>). */}
        <dl className="flex flex-col gap-3">
          {ANSWERS.map((item, index) => (
            <div key={item.question}>
              <dt className="text-xs font-semibold text-violet-300">
                {index + 1}. {item.question}
              </dt>
              <dd className="mt-0.5 text-sm text-foreground">{item.answer}</dd>
            </div>
          ))}
        </dl>

        {/* the two buttons. they are only pictures of buttons. */}
        <div className="flex cursor-default gap-2 select-none">
          <span className={flatButtonStyles({ variant: "primary", size: "sm" })}>
            <CheckIcon className="h-4 w-4" />
            Approve
          </span>
          <span className={flatButtonStyles({ variant: "outline", size: "sm" })}>
            <CloseIcon className="h-4 w-4 text-danger" />
            Reject
          </span>
        </div>
      </div>
    </div>
  );
}
