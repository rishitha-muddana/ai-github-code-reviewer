export type Edit = { file: string; find: string; replace: string };

// One problem the AI thinks it found, with the test and fix that should prove it
export type Finding = {
  title: string;
  file: string;
  line: number;
  why: string;
  // Empty when the bug can't be shown in a short test, like a memory leak
  test: { file: string; code: string } | null;
  fix: Edit[];
};

export type Answer = {
  model: string;
  findings: Finding[];
  // Files the AI never saw, so the comment can say so
  notRead: string[];
  // How the answer was made, when it wasn't made just now
  saved?: string;
};

export const REASONS = {
  'proven': 'The test fails on this pull request and passes with the fix.',
  'no-test': "The AI says a short test can't show this, so nothing has checked it.",
  'no-failure': "The test passes on this pull request, so it doesn't show a bug.",
  'still-fails': 'The test still fails with the suggested fix, so the test or the fix is wrong.',
  'breaks-tests': "The suggested fix breaks the project's own tests.",
  'random': 'The test gives a different result each time.',
  'bad-fix': "The suggested fix doesn't match the code.",
  'bad-test': "The test can't be added to this project.",
} as const;

export type Reason = keyof typeof REASONS;

export type Proof = {
  reason: Reason;
  // The end of what the failing test printed
  output: string;
  // Which older finding this one repeats, if any
  repeats?: number;
};

export type Remembered = Finding & { reason: Reason; output: string; fixedIn?: string };

export type FileChange = { path: string; status: string; patch: string };

export type Pull = {
  title: string;
  description: string;
  base: string;
  head: string;
  files: FileChange[];
  // Changed files that aren't part of the project being reviewed
  outside: string[];
};
