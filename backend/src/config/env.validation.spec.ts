// these tests check the start-up check of the settings. no server and no database are needed.

// borrows the function under test and the type of the settings.
import { checkEnv, Env } from './env.validation';

// a set of correct settings. every value here is made up.
const GOOD: Env = {
  DATABASE_URL: 'postgresql://someone:made-up-password@localhost:5432/studycircle?schema=public',
  JWT_ACCESS_SECRET: 'k'.repeat(48),
  FRONTEND_URL: 'http://localhost:3001',
  MAIL_USER: 'team@studycircle.test',
  MAIL_APP_PASSWORD: 'abcd efgh ijkl mnop',
};

// "describe" groups tests that belong together.
describe('checkEnv', () => {
  // "it" is one test. correct settings give no problem at all.
  it('accepts correct settings', () => {
    expect(checkEnv(GOOD)).toEqual({ errors: [], warnings: [] });
  });

  // "it.each" runs the same test once for every row: the setting, the wrong value.
  it.each([
    ['DATABASE_URL', undefined],
    ['DATABASE_URL', 'not a link'],
    ['DATABASE_URL', 'mysql://a:b@localhost/studycircle'],
    ['DATABASE_URL', 'postgresql://a:b@localhost:5432'],
    ['JWT_ACCESS_SECRET', undefined],
    ['JWT_ACCESS_SECRET', 'short'],
    ['JWT_ACCESS_SECRET', 'random_value_that_is_at_least_x_characters_long'],
    ['FRONTEND_URL', undefined],
    ['FRONTEND_URL', 'localhost:3001'],
    ['FRONTEND_URL', 'http://localhost:3001/app'],
    ['NODE_ENV', 'Production'],
    ['PORT', ''],
    ['PORT', '70000'],
    ['UPLOAD_DIR', '   '],
    ['SWAGGER_ENABLED', 'yes'],
    ['MAIL_USER', ''],
    ['MAIL_USER', 'your_team_address@example.com'],
    ['MAIL_APP_PASSWORD', ''],
    ['MAIL_APP_PASSWORD', 'change_me_app_password'],
  ])('names %s when it is wrong (%s)', (name, value) => {
    // "{ ...GOOD }" copies the correct settings, then one of them is replaced.
    const { errors } = checkEnv({ ...GOOD, [name]: value });
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain(name);
  });

  // safety: a wrong value must never appear in a message.
  it('never prints a value', () => {
    const { errors } = checkEnv({
      ...GOOD,
      DATABASE_URL: 'mysql://someone:top-secret-1@localhost/db',
      JWT_ACCESS_SECRET: 'top-secret-2',
      MAIL_APP_PASSWORD: 'top-secret-3',
    });
    expect(errors).toHaveLength(3);
    expect(errors.join(' ')).not.toContain('top-secret');
  });

  // a developer computer may run without mail.
  it('only warns when both mail settings are empty outside the live site', () => {
    const result = checkEnv({ ...GOOD, MAIL_USER: '', MAIL_APP_PASSWORD: '' });
    expect(result.errors).toEqual([]);
    expect(result.warnings).toHaveLength(1);
  });

  it('accepts the mail script instead of the app password, and online storage', () => {
    const result = checkEnv({
      ...GOOD,
      MAIL_APP_PASSWORD: '',
      MAIL_SCRIPT_URL: 'https://script.google.com/macros/s/demo/exec',
      MAIL_SCRIPT_SECRET: 's'.repeat(32),
      STORAGE_DRIVER: 'supabase',
      SUPABASE_URL: 'https://demo.supabase.co',
      SUPABASE_SERVICE_KEY: 'made-up-key',
      SUPABASE_BUCKET: 'uploads',
      TRUST_PROXY: '3',
    });
    expect(result).toEqual({ errors: [], warnings: [] });
  });

  it('names every missing part of the script and storage settings', () => {
    const { errors } = checkEnv({
      ...GOOD,
      MAIL_SCRIPT_URL: 'http://example.com',
      STORAGE_DRIVER: 'supabase',
      TRUST_PROXY: 'all',
    });
    for (const name of ['MAIL_SCRIPT_URL', 'MAIL_SCRIPT_SECRET', 'SUPABASE_URL', 'SUPABASE_SERVICE_KEY', 'SUPABASE_BUCKET', 'TRUST_PROXY']) {
      expect(errors.join(' ')).toContain(name);
    }
  });

  // the live site needs mail and https.
  it('requires mail and https on the live site', () => {
    const { errors } = checkEnv({ ...GOOD, NODE_ENV: 'production', MAIL_USER: '', MAIL_APP_PASSWORD: '' });
    expect(errors.join(' ')).toContain('FRONTEND_URL');
    expect(errors.join(' ')).toContain('MAIL_USER');
    expect(errors.join(' ')).toContain('MAIL_APP_PASSWORD');
  });
});
