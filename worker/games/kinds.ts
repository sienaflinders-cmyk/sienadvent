// Game kinds the Worker knows. Each one says how to read a guess and how to mark it.
// A new puzzle later = a new entry here + a screen for it in src/games/.
import type { GameKind, Mark } from '../../shared/game';
import { markGuess } from '../../shared/game';
import WORDS from './words5';

export type Kind = {
  length: number;
  maxGuesses: number;
  /** Tidy a typed guess, or say why it isn't allowed. */
  check(guess: string, answer: string): { ok: true; guess: string } | { ok: false; error: string };
  /** Tidy an answer Siena types in Studio, or say why it can't be used. */
  checkAnswer(answer: string): { ok: true; answer: string } | { ok: false; error: string };
  mark(guess: string, answer: string): Mark[];
};

let allowed: Set<string> | null = null;
const allowedWords = () => (allowed ??= new Set(WORDS.split(' ')));

const word: Kind = {
  length: 5,
  maxGuesses: 6,
  check(raw, answer) {
    const guess = String(raw ?? '').trim().toLowerCase();
    if (!/^[a-z]{5}$/.test(guess)) return { ok: false, error: 'Five letters, please' };
    if (guess !== answer && !allowedWords().has(guess)) return { ok: false, error: 'Not in the word list' };
    return { ok: true, guess };
  },
  checkAnswer(raw) {
    const answer = String(raw ?? '').trim().toLowerCase();
    if (!/^[a-z]{5}$/.test(answer)) return { ok: false, error: 'The answer must be five letters (a–z)' };
    return { ok: true, answer };
  },
  mark: markGuess,
};

export const KINDS: Record<GameKind, Kind> = { word };
export const isKind = (k: unknown): k is GameKind => typeof k === 'string' && k in KINDS;
