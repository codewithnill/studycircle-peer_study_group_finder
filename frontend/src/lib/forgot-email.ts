// carries the email typed on the login page over to the "forgot password" page.
// safety: it stays only in the memory of this tab. it is never put in the address or saved in the browser,
// so it cannot show up in the history, and a reload forgets it.

// the last email that was carried over. empty until the link on the login page is clicked.
let typedEmail = "";

// keeps the email, just before the browser moves to the "forgot password" page.
export function saveTypedEmail(email: string) {
  typedEmail = email;
}

// gives the kept email to the "forgot password" form, or an empty text.
export function readTypedEmail() {
  return typedEmail;
}
