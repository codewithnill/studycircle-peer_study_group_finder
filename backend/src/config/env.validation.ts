// this file checks the settings (environment variables) before the server starts.
// an environment variable is a named setting that lives outside the code, usually in backend/.env.
// checking early is useful: a wrong setting stops the start with a clear message, not a strange error later.

// borrows the shortest allowed length of the login secret, so the number is written in one place only.
import { MIN_JWT_SECRET_LENGTH } from '../auth/auth.constants';

// the shape of the settings: every name points to a text, or to nothing when it is not set.
export type Env = Record<string, string | undefined>;

// what the check gives back.
export interface EnvCheckResult {
  // reasons that stop the server.
  errors: string[];
  // notes that are shown, while the server still starts.
  warnings: string[];
}

// the only words that NODE_ENV may hold.
// safety: the code turns on safer cookies only for the exact word "production", so a typo must not pass.
const NODE_ENV_WORDS = ['development', 'test', 'production'];
// parts of the example texts in .env.example. a real secret never holds them.
const EXAMPLE_SECRET_PARTS = ['change_me', 'random_value_that_is_at_least'];
// a simple email shape: something, "@", something, a dot, something, and no spaces.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// a google app password is exactly 16 letters.
const APP_PASSWORD_PATTERN = /^[a-z]{16}$/i;
// the biggest port number a computer has.
const MAX_PORT = 65535;
// the shortest allowed secret of the mail script.
const MIN_SCRIPT_SECRET_LENGTH = 32;

// turns a text into a parsed link, or gives "null" when the text is not a link.
function parseUrl(value: string): URL | null {
  try {
    // "URL" is built into node. it splits a link into parts such as the protocol and the host.
    return new URL(value);
  } catch {
    // safety: the original error can hold the whole link with its password, so it is dropped.
    return null;
  }
}

// checks the database address. it adds a reason to "errors" when something is wrong.
function checkDatabaseUrl(env: Env, errors: string[]): void {
  const value = env['DATABASE_URL'];
  // the server cannot work without a database.
  if (!value) {
    errors.push('DATABASE_URL is missing.');
    return;
  }
  const url = parseUrl(value);
  // the link must start with postgresql:// or postgres://.
  const isPostgres = url?.protocol === 'postgresql:' || url?.protocol === 'postgres:';
  // "pathname" is the part after the host, such as "/studycircle". it names the database.
  if (!url || !isPostgres || url.pathname.length < 2) {
    // safety: the link holds the database password, so the message never shows it.
    errors.push('DATABASE_URL is not a PostgreSQL link with a database name.');
  }
}

// checks the secret that signs the login tokens.
function checkJwtSecret(env: Env, errors: string[]): void {
  const value = env['JWT_ACCESS_SECRET'];
  // a short secret can be guessed, and then anyone could make a fake login.
  if (!value || value.length < MIN_JWT_SECRET_LENGTH) {
    errors.push(`JWT_ACCESS_SECRET is missing or shorter than ${MIN_JWT_SECRET_LENGTH} characters.`);
    return;
  }
  // safety: the example text is public, so it is not a secret at all.
  if (EXAMPLE_SECRET_PARTS.some((part) => value.includes(part))) {
    errors.push('JWT_ACCESS_SECRET still holds the example text.');
  }
}

// checks the address of the frontend.
function checkFrontendUrl(env: Env, isLive: boolean, errors: string[]): void {
  const value = env['FRONTEND_URL'];
  if (!value) {
    errors.push('FRONTEND_URL is missing.');
    return;
  }
  const url = parseUrl(value);
  // "origin" is only the protocol, host and port. the browser sends exactly this, so nothing else may be added.
  // slashes at the end are removed first, because the app setup removes them too.
  const isPlainAddress = url !== null && ['http:', 'https:'].includes(url.protocol) && url.origin === value.replace(/\/+$/, '');
  if (!isPlainAddress) {
    errors.push('FRONTEND_URL must be only an address such as http://localhost:3001, with no path.');
    return;
  }
  // safety: a live site must use https, so that cookies and passwords travel locked (encrypted).
  if (isLive && url.protocol !== 'https:') {
    errors.push('FRONTEND_URL must start with https on the live site.');
  }
}

// checks the settings that have a default value. they are looked at only when they are written.
function checkOptional(env: Env, errors: string[]): void {
  const port = env['PORT'];
  // "undefined" means not written at all. an empty text would make the server pick a random port.
  if (port !== undefined) {
    // only digits are allowed, and the number must be a real port.
    const isPort = /^\d+$/.test(port) && Number(port) >= 1 && Number(port) <= MAX_PORT;
    if (!isPort) errors.push(`PORT must be a whole number from 1 to ${MAX_PORT}, or not written at all.`);
  }
  const swagger = env['SWAGGER_ENABLED'];
  // only the two exact words are read, so a typo such as "ture" is reported and not silently ignored.
  if (swagger && swagger !== 'true' && swagger !== 'false') {
    errors.push('SWAGGER_ENABLED must be empty, true or false.');
  }
  const uploadDir = env['UPLOAD_DIR'];
  const proxyCount = env['TRUST_PROXY'];
  // the number of helper servers in front of this one. a big number would let visitors fake their address.
  if (proxyCount && !/^[0-5]$/.test(proxyCount)) {
    errors.push('TRUST_PROXY must be a whole number from 0 to 5, or not written at all.');
  }
  // an empty value is fine (the default folder is used). a value of only spaces is a mistake.
  if (uploadDir && uploadDir.trim() === '') errors.push('UPLOAD_DIR holds only spaces.');
}

// checks the settings of the google mail script.
function checkMailScript(env: Env, errors: string[]): void {
  const url = parseUrl(env['MAIL_SCRIPT_URL'] ?? '');
  // safety: the mail text and the secret are sent to this address, so only google's script host is accepted.
  if (url?.protocol !== 'https:' || url.hostname !== 'script.google.com') {
    errors.push('MAIL_SCRIPT_URL must be an https://script.google.com address.');
  }
  // safety: a short secret can be guessed, and then a stranger could send mail from the team address.
  if ((env['MAIL_SCRIPT_SECRET'] ?? '').length < MIN_SCRIPT_SECRET_LENGTH) {
    errors.push(`MAIL_SCRIPT_SECRET is missing or shorter than ${MIN_SCRIPT_SECRET_LENGTH} characters.`);
  }
  // the team address is still needed, because contact messages are sent to it.
  if (!EMAIL_PATTERN.test(env['MAIL_USER'] ?? '')) {
    errors.push('MAIL_USER is missing or not a real email address.');
  }
}

// checks where uploaded files are kept.
function checkStorage(env: Env, isLive: boolean, result: EnvCheckResult): void {
  const driver = env['STORAGE_DRIVER'] ?? '';
  if (driver !== '' && driver !== 'local' && driver !== 'supabase') {
    result.errors.push('STORAGE_DRIVER must be empty, local or supabase.');
    return;
  }
  if (driver !== 'supabase') {
    // a note only, because a server with a lasting disk may keep files there.
    if (isLive) result.warnings.push('files are kept on the disk of this server. some hosts wipe it on restart.');
    return;
  }
  // safety: the key opens every file, so it travels over https only.
  if (parseUrl(env['SUPABASE_URL'] ?? '')?.protocol !== 'https:') {
    result.errors.push('SUPABASE_URL must be an https address.');
  }
  if (!env['SUPABASE_SERVICE_KEY']) result.errors.push('SUPABASE_SERVICE_KEY is missing.');
  if (!env['SUPABASE_BUCKET']) result.errors.push('SUPABASE_BUCKET is missing.');
}

// checks the mail settings.
// on the live site both are required. on a developer computer both may be empty, and mail is then off.
function checkMail(env: Env, isLive: boolean, result: EnvCheckResult): void {
  // with the google script, no app password is needed.
  if (env['MAIL_SCRIPT_URL']) {
    checkMailScript(env, result.errors);
    return;
  }
  // "?? ''" turns a missing value into an empty text.
  const user = env['MAIL_USER'] ?? '';
  // google shows the app password in groups with spaces, so the spaces are removed first.
  const password = (env['MAIL_APP_PASSWORD'] ?? '').replace(/\s+/g, '');

  // both empty on a developer computer: only a note.
  if (!user && !password && !isLive) {
    result.warnings.push('MAIL_USER and MAIL_APP_PASSWORD are empty, so no email can be sent.');
    return;
  }
  // from here on, each of the two must be present and look right.
  if (!user) {
    result.errors.push('MAIL_USER is missing.');
  } else if (!EMAIL_PATTERN.test(user) || user.endsWith('@example.com')) {
    result.errors.push('MAIL_USER is not a real email address.');
  }
  if (!password) {
    result.errors.push('MAIL_APP_PASSWORD is missing.');
  } else if (!APP_PASSWORD_PATTERN.test(password)) {
    // safety: the message gives the rule only, never the password.
    result.errors.push('MAIL_APP_PASSWORD must be the 16 letter Google app password.');
  }
}

// checks every setting the running server needs, and collects all problems at once.
// collecting them all means one restart is enough to see everything that is wrong.
// safety: every message names the setting and never prints its value.
export function checkEnv(env: Env): EnvCheckResult {
  const result: EnvCheckResult = { errors: [], warnings: [] };
  const nodeEnv = env['NODE_ENV'];
  // an empty or missing NODE_ENV is allowed and means a developer computer.
  if (nodeEnv && !NODE_ENV_WORDS.includes(nodeEnv)) {
    result.errors.push(`NODE_ENV must be empty or one of: ${NODE_ENV_WORDS.join(', ')}.`);
  }
  // "live" means the real site that real people use.
  const isLive = nodeEnv === 'production';
  checkDatabaseUrl(env, result.errors);
  checkJwtSecret(env, result.errors);
  checkFrontendUrl(env, isLive, result.errors);
  checkOptional(env, result.errors);
  checkMail(env, isLive, result);
  checkStorage(env, isLive, result);
  return result;
}
