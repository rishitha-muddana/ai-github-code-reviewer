import json from './data.json';

export type Edit = { file: string; find: string; replace: string };
export type Finding = { title: string; file: string; line: number; why: string; test: { file: string; code: string }; fix: Edit[]; output: string };
export type Change = {
  id: string; project: string; title: string; description: string; bug: boolean; where: string; answer: string; patch: string;
  january: { review: string; found: 'yes' | 'asks' | 'no'; falseAlarms: string[] };
  finding: Finding | null; more: { title: string; why: string }[]; needsNode: boolean; code: Record<string, string>;
};
type Place = { bugs: number; january: number; januaryAsked: number; now: number };
export type RealChange = {
  id: string; repo: string; change: string; fix: string; what: string;
  january: { found: 'yes' | 'asks' | 'no'; says: string }; now: { found: 'yes' | 'no'; says: string };
};
type Test = { file: string; code: string };
export type Saved = { note: string; before: string; after: string };
export type Bug = Finding & { fixedIn: string; run?: { test: Test; fixed: Record<string, string> }; saved?: Saved; turnedDown: { why: string; reason: string }[] };
export type App = { id: string; name: string; about: string; repo: string; site: string; before: string; code: Record<string, string>; bugs: Bug[] };
type Tally = { bugs: number; january: { found: number; asked: number }; now: { found: number } };
type Data = {
  mine: App[];
  summary: {
    model: string; changes: number; bugs: number;
    january: { found: number; asked: number; missed: number; falseAlarms: number };
    now: { found: number; missed: number; alsoRight: number; unproven: number; falseAlarms: number };
    byPlace: Record<string, Place>;
  };
  real: { summary: Tally & { rounds: Tally[] }; changes: RealChange[] };
  changes: Change[];
};
export const data = json as unknown as Data;
