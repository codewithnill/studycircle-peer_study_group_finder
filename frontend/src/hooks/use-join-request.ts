// "use client" must be the very first line. this hook runs in the browser.
"use client";

// useEffect runs code after a draw. useRef keeps a value without drawing again. useState remembers a value.
import { useEffect, useRef, useState } from "react";
// borrows the error helpers.
import { getErrorMessage, getErrorStatus } from "@/lib/api-error";
// borrows the api calls of join requests.
import {
  ANSWER_ALL_QUESTIONS_MESSAGE,
  findMyLatestRequest,
  listJoinQuestions,
  QUESTIONS_CHANGED_MESSAGE,
  sendJoinRequest,
} from "@/lib/join-requests";
// borrows the shapes of a request and a question. "import type" loads no running code.
import type { JoinQuestion, MyJoinRequest } from "@/types/join-request";

// a short message shown under the top card of the group page.
export type JoinNotice = { tone: "info" | "error"; text: string };

// what is known about the student's request. "groupId" says which group the answer belongs to.
type Lookup =
  | { groupId: number; status: "ready"; request: MyJoinRequest | null }
  | { groupId: number; status: "error"; message: string };

// everything typed and shown for one group. a change of group starts fresh.
type Form = {
  groupId: number | null;
  isOpen: boolean;
  // the questions of the group, or null before they arrive.
  questions: JoinQuestion[] | null;
  // why the questions did not load, or null.
  questionsError: string | null;
  isLoadingQuestions: boolean;
  // true when the leader changed the questions while the student was answering.
  questionsChanged: boolean;
  // the typed answers, and the message under each box. the key is the question id.
  answers: Record<number, string>;
  answerErrors: Record<number, string>;
  notice: JoinNotice | null;
  isSending: boolean;
};

const EMPTY_FORM: Form = {
  groupId: null,
  isOpen: false,
  questions: null,
  questionsError: null,
  isLoadingQuestions: false,
  questionsChanged: false,
  answers: {},
  answerErrors: {},
  notice: null,
  isSending: false,
};

/**
 * the join request logic of the group page.
 * "groupId" is null when nothing is needed (still loading, or already a member).
 * "onGroupChanged" asks the page to load the group again.
 */
export function useJoinRequest(groupId: number | null, onGroupChanged: () => void) {
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [form, setForm] = useState<Form>(EMPTY_FORM);
  // a number that grows on each refresh, so the effect below runs again.
  const [attempt, setAttempt] = useState(0);
  // grows on each change made here, so an older reply cannot overwrite a newer fact.
  const versionRef = useRef(0);

  // reads the student's newest request for this group.
  useEffect(() => {
    if (groupId === null) return;
    // turns true when the page is left, so a late reply is ignored.
    let ignore = false;
    const version = versionRef.current;

    findMyLatestRequest(groupId)
      .then((request) => {
        if (!ignore && version === versionRef.current) setLookup({ groupId, status: "ready", request });
      })
      .catch((error: unknown) => {
        if (ignore) return;
        // a failed quiet refresh keeps the answer already on screen.
        setLookup((old) =>
          old?.groupId === groupId && old.status === "ready"
            ? old
            : { groupId, status: "error", message: getErrorMessage(error) },
        );
      });

    return () => {
      ignore = true;
    };
  }, [groupId, attempt]);

  // only an answer for the group on screen counts.
  const current = lookup && lookup.groupId === groupId ? lookup : null;
  // the form of another group is treated as empty.
  const view = form.groupId === groupId ? form : { ...EMPTY_FORM, groupId };

  // changes some parts of the form of this group.
  function patch(changes: Partial<Form>) {
    setForm((old) => ({ ...(old.groupId === groupId ? old : { ...EMPTY_FORM, groupId }), ...changes }));
  }

  // asks the server again.
  function refresh() {
    setAttempt((value) => value + 1);
  }

  // saves a request that the server just sent back (after a send or a cancel).
  function setRequest(request: MyJoinRequest, notice: JoinNotice) {
    if (groupId === null) return;
    versionRef.current += 1;
    setLookup({ groupId, status: "ready", request });
    patch({ isOpen: false, questions: null, answers: {}, answerErrors: {}, notice, isSending: false });
  }

  // shows why an action failed because the page was out of date, then loads fresh facts.
  function handleOutOfDate(text: string) {
    versionRef.current += 1;
    patch({ isOpen: false, answerErrors: {}, notice: { tone: "error", text }, isSending: false });
    refresh();
    onGroupChanged();
  }

  // asks for the questions. it runs when the card opens, and again after a change or a failure.
  async function loadQuestions() {
    if (groupId === null) return;
    patch({ isLoadingQuestions: true, questionsError: null });

    try {
      const questions = await listJoinQuestions(groupId);
      // "old" is the newest state, so words typed during the wait are not lost.
      setForm((old) => {
        // the page moved to another group, so this reply is not needed.
        if (old.groupId !== groupId) return old;
        // keeps the typed answers. new ids are matched by the words of the question.
        const answers: Record<number, string> = {};
        for (const item of questions) {
          const before = old.questions?.find((question) => question.question === item.question);
          answers[item.id] = old.answers[item.id] ?? (before ? old.answers[before.id] : undefined) ?? "";
        }
        return { ...old, questions, answers, answerErrors: {}, questionsChanged: false, isLoadingQuestions: false };
      });
    } catch (error) {
      const status = getErrorStatus(error);
      // the group became full, closed, or removed, or a request already waits.
      if (status === 409 || status === 403) {
        handleOutOfDate(getErrorMessage(error));
        return;
      }
      if (status === 404) {
        handleOutOfDate("This group does not take join requests any more.");
        return;
      }
      patch({ isLoadingQuestions: false, questionsError: getErrorMessage(error) });
    }
  }

  // sends the request with the answers.
  async function send() {
    // a second click while sending does nothing, and nothing is sent without the questions.
    if (groupId === null || view.isSending || !view.questions) return;

    // every question needs an answer. spaces alone do not count.
    const answers = view.questions.map((item) => ({
      question_id: item.id,
      answer: (view.answers[item.id] ?? "").trim(),
    }));
    const answerErrors: Record<number, string> = {};
    for (const item of answers) {
      if (item.answer === "") answerErrors[item.question_id] = "Please answer this question.";
    }
    const firstMissing = answers.find((item) => item.answer === "");
    if (firstMissing) {
      patch({ answerErrors, notice: null });
      // moves the cursor to the first empty box.
      document.getElementById(`join-answer-${firstMissing.question_id}`)?.focus();
      return;
    }

    patch({ isSending: true, answerErrors: {}, notice: null });

    try {
      const request = await sendJoinRequest(groupId, answers);
      setRequest(request, { tone: "info", text: "Request sent. The group leader will answer it." });
    } catch (error) {
      const status = getErrorStatus(error);
      const message = getErrorMessage(error);
      // the leader changed the questions. the card stays open and offers to load the new ones.
      if (message === QUESTIONS_CHANGED_MESSAGE || message === ANSWER_ALL_QUESTIONS_MESSAGE) {
        patch({ isSending: false, questionsChanged: true });
        return;
      }
      // 409: already pending, already a member, or the group is full. the server's sentence says which.
      if (status === 409) {
        handleOutOfDate(message);
        return;
      }
      // 404: the group was closed or removed while the page was open.
      if (status === 404) {
        handleOutOfDate("This group does not take join requests any more.");
        return;
      }
      // everything else keeps the typed words, so nothing has to be written twice.
      const text = status === 429 ? "You are sending requests too fast. Please wait one minute, then try again." : message;
      patch({ isSending: false, notice: { tone: "error", text } });
    }
  }

  return {
    lookup: current,
    isOpen: view.isOpen,
    questions: view.questions,
    questionsError: view.questionsError,
    isLoadingQuestions: view.isLoadingQuestions,
    questionsChanged: view.questionsChanged,
    answers: view.answers,
    answerErrors: view.answerErrors,
    notice: view.notice,
    isSending: view.isSending,
    // opens or closes the card with the questions. opening asks for the newest questions.
    toggle: () => {
      patch({ isOpen: !view.isOpen, notice: null });
      if (!view.isOpen) void loadQuestions();
    },
    close: () => patch({ isOpen: false }),
    // saves one typed answer and removes the old message under that box.
    setAnswer: (questionId: number, answer: string) => {
      const answerErrors = { ...view.answerErrors };
      delete answerErrors[questionId];
      patch({ answers: { ...view.answers, [questionId]: answer }, answerErrors });
    },
    loadQuestions,
    // runs on "try again" after the lookup failed.
    retry: () => {
      setLookup(null);
      refresh();
    },
    refresh,
    send,
    setRequest,
    handleOutOfDate,
  };
}

// the type of everything the hook gives back, for the components that draw it.
export type JoinRequestControls = ReturnType<typeof useJoinRequest>;
