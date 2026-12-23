// the largest number that a postgres "integer" column can hold (2 to the power of 31, minus 1).
// every normal id in this project (users, groups, subjects, sessions) is stored in an integer column.
// an id in the address that is bigger than this can never match a row.
// prisma would throw an error for such a number, and the reply would be a 500 error.
// so the code checks the id against this limit first and answers "not found" without asking the database.
export const MAX_INT_ID = 2_147_483_647;

// the largest number that a postgres "bigint" column can hold (2 to the power of 63, minus 1).
// the fast-growing tables (messages, and later the reports and admin actions targets) use bigint ids.
// the "n" at the end makes it a javascript bigint, because a normal javascript number cannot hold this value exactly.
// a bigint id in the address or in a cursor that is bigger than this can never match a row, so it is refused first.
export const MAX_BIGINT_ID = 9_223_372_036_854_775_807n;
