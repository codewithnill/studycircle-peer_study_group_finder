// this file runs before each test file.

// adds checks about the page to "expect", for example toBeInTheDocument() and toBeDisabled().
import "@testing-library/jest-dom";

// a made-up api address for tests. no test sends a real request.
process.env.NEXT_PUBLIC_API_URL = "http://api.test/api/v1";
