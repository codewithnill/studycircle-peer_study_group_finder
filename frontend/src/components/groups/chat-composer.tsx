// "use client" must be the very first line. this part runs in the browser and reads typing.
"use client";

// useState remembers the typed text. the two types describe the form and keyboard events.
import { useState, type FormEvent, type KeyboardEvent } from "react";
// borrows the shared button and text box looks.
import { buttonStyles } from "@/components/ui/button-styles";
import { inputClasses } from "@/components/ui/form-field";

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
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  // sends the text. it is cleared only after the server accepted it, so nothing typed gets lost.
  async function send() {
    const body = text.trim();
    if (body === "" || isSending) return;
    setIsSending(true);
    setError(null);
    const problem = await onSend(body);
    if (problem === null) setText("");
    else setError(problem);
    setIsSending(false);
  }

  function handleSubmit(event: FormEvent) {
    // stops the browser from loading the page again.
    event.preventDefault();
    void send();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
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
          className={`${inputClasses(false)} max-h-32 min-w-0 flex-1 resize-none py-2.5 text-base! field-sizing-content h-auto! min-h-11 sm:text-sm!`}
        />
        <button type="submit" disabled={isSending || text.trim() === ""} className={buttonStyles()}>
          {isSending ? "Sending..." : "Send"}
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
