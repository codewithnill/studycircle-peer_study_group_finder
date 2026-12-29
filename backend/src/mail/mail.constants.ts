// the name under which the mail transport is handed to the mail service.
// a "transport" is the object that really delivers an email.
// a name is needed because the transport is a plain object and not a class of this project.
export const MAIL_TRANSPORT = 'MAIL_TRANSPORT';

// the longest waits, in milliseconds, before a send is given up.
// without them, a request could hang for minutes when gmail does not answer.
export const MAIL_CONNECT_TIMEOUT_MS = 10_000;
export const MAIL_SOCKET_TIMEOUT_MS = 15_000;
