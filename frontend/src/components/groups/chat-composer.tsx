// "use client" must be the very first line. this part runs in the browser and reads typing.
"use client";

// useState remembers the typed text. the two types describe the form and keyboard events.
import { useState, type FormEvent, type KeyboardEvent } from "react";
// borrows the shared button and text box looks.
import { buttonStyles } from "@/components/ui/button-styles";
import { inputClasses } from "@/components/ui/form-field";
// borrows the paper plane picture for the send button.
import { SendIcon } from "@/components/ui/icons";

// the same limit as the server: 2000 characters.
const MAX_LENGTH = 2000;

type ChatComposerProps = {
  // gives back null on success, or the words to show on failure.
  onSend: (body: string) => Promise<string | null>;
};

/**
 * the message box and the send button.
 */
export function ChatComposer({ onSend }: ChatComposerProps) {
  // the typed text.
  const [text, setText] = useState("");
  // the words to show when sending fails.
  const [error, setError] = useState<string | null>(null);
  // true while the message is on its way.
  const [isSending, setIsSending] = useState(false);

  // sends the text. it is cleared only after the server accepted it, so nothing typed gets lost.
  async function send() {
    // spaces at both ends are removed.
    const body = text.trim();
    // an empty message, or a second press, does nothing.
    if (body === "" || isSending) return;
    setIsSending(true);
    // the old error goes away first.
    setError(null);
    const problem = await onSend(body);
    if (problem === null) setText("");
    else setError(problem);
    setIsSending(false);
  }

  // runs when the send button is pressed.
  function handleSubmit(event: FormEvent) {
    // stops the browser from loading the page again.
    event.preventDefault();
    void send();
  }

  // makes the "enter" key send the message on a computer.
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // other keys, and "shift + enter" for a new line, work as usual.
    if (event.key !== "Enter" || event.shiftKey) return;
    // "isComposing" is true while a keyboard (for example bangla) is still building a word.
    if (event.nativeEvent.isComposing) return;
    // a "coarse pointer" is a finger. on a phone, enter makes a new line and the button sends.
    if (window.matchMedia("(pointer: coarse)").matches) return;
    event.preventDefault();
    void send();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2 border-t border-line p-3 sm:p-4">
      <div className="flex items-end gap-2">
        {/* 16px text on a phone stops some phones from zooming in while typing. */}
        <textarea
          aria-label="Message"
          aria-describedby={error ? "chat-send-error" : undefined}
          placeholder="Write a message"
          rows={1}
          maxLength={MAX_LENGTH}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={handleKeyDown}
          className={`${inputClasses(false)} max-h-32 min-w-0 flex-1 resize-none py-2.5 text-base! field-sizing-content h-auto! min-h-11 rounded-3xl! px-4 sm:text-sm!`}
        />
        {/* a round button. "aria-label" gives it a name, because it shows only a picture. */}
        <button
          type="submit"
          disabled={isSending || text.trim() === ""}
          aria-label={isSending ? "Sending message" : "Send message"}
          className={`${buttonStyles()} w-11 shrink-0 rounded-full! px-0!`}
        >
          {isSending ? (
            // a turning ring while the message is on its way. it stands still when motion is turned off.
            <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none" />
          ) : (
            <SendIcon />
          )}
        </button>
      </div>
      {error && (
        <p id="chat-send-error" role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
