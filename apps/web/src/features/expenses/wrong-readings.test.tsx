// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Suggestions } from '@money-tracker/shared';
import { ProfileScreen } from '@/features/profile/profile-screen';
import { SessionProvider } from '@/features/session/session';
import { ANA, COFFEE, expense, fakeApi } from '@/test/fake-api';
import { bs } from '@/text/bs';
import { sentencesSchema } from '../../../../api/evals/score';
import { AddExpense } from './add-expense';
import { EntryTextProvider } from './entry-text';
import { toSentence, wrongReadings, type SavedRow } from './wrong-readings';

vi.mock('next/navigation', () => ({ usePathname: () => '/dodaj' }));

const OWNER = { ...ANA, canMarkWrong: true };
const [coffee] = COFFEE.expenses;
const answer = (change: Partial<Suggestions> = {}): Suggestions => ({ ...COFFEE, ...change });
const reading = (change?: Partial<Suggestions>) => ({ text: 'jucer kafa 2', today: '2026-12-02', answer: answer(change) });
const row = (saved: Partial<SavedRow['saved']>, suggested: Partial<SavedRow['suggested']> = {}): SavedRow => ({
  suggested: { ...coffee!, ...suggested },
  saved: { item: 'Kafa', amount: 200, currency: 'BAM', category: 'drinks', date: '2026-12-01', ...saved },
});

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe('the file for the evals', () => {
  it('has the format the evals read, with what was saved as the correct answer', () => {
    const sentence = toSentence(reading(), [row({ amount: 1250, category: 'food' })]);
    expect(sentencesSchema.parse(JSON.parse(JSON.stringify([sentence])))).toMatchObject([
      { origin: 'real', today: '2026-12-02', text: 'jucer kafa 2', expect: [{ item: ['Kafa'], amount: '12,50', category: ['food'], date: '2026-12-01' }], wrongAnswer: COFFEE },
    ]);
    expect(sentence.check).toBeUndefined();
  });

  it('leaves empty what the sentence may not say, and asks a person to look', () => {
    const { expect: [first], check } = toSentence(reading(), [row({}, { amount: null, date: null })]);
    expect(first).toMatchObject({ amount: null, date: null });
    expect(check).toHaveLength(2);
    expect(toSentence(reading(), [row({}, { amount: null, unconfirmed: true })]).expect[0]).toMatchObject({ amount: '2,00' }); // it was in the text
    expect(toSentence(reading(), [row({ amount: 500 }, { amount: null, otherCurrency: true })]).expect[0]).toMatchObject({ amount: null, otherCurrency: true });
  });

  it('says when the correct answer has to be written by hand', () => {
    expect(toSentence(reading(), [row({})]).check?.[0]).toContain('as the AI read it');
    expect(toSentence(reading({ expenses: [] }), null)).toMatchObject({ expect: [], check: [expect.stringContaining('Nothing was saved')] });
    expect(toSentence(reading({ unusedNumbers: ['60'] }), [row({ amount: 300 })]).check?.[0]).toContain('60');
  });
});

async function add(me: typeof ANA, suggestions: Suggestions) {
  const { calls } = fakeApi({ 'GET /me': me, 'POST /extract/text': suggestions, [`POST /spaces/${ANA.currentSpaceId}/expenses`]: { expenses: [expense(ANA.currentSpaceId)] } });
  render(<SessionProvider><EntryTextProvider><AddExpense /></EntryTextProvider></SessionProvider>);
  fireEvent.change(await screen.findByLabelText(bs.add.text), { target: { value: 'kafa 2' } });
  fireEvent.click(screen.getByRole('button', { name: bs.add.read }));
  return calls;
}
const markButton = () => screen.queryByRole('button', { name: bs.wrong.mark });

describe('the button', () => {
  it('comes after saving, and keeps the sentence only when it is tapped, and only here', async () => {
    const warnings = vi.spyOn(console, 'error');
    const calls = await add(OWNER, COFFEE);
    fireEvent.click(await screen.findByRole('button', { name: bs.common.save }));
    await screen.findByText(bs.add.savedTitle);
    expect(wrongReadings(ANA.id)).toEqual([]);
    const before = calls.length;
    fireEvent.click(markButton()!);
    expect(screen.getByText(bs.wrong.kept)).toBeTruthy();
    expect(wrongReadings(ANA.id)).toMatchObject([{ text: 'kafa 2', wrongAnswer: COFFEE }]);
    expect(wrongReadings('someone else')).toEqual([]);
    expect(calls.length).toBe(before); // nothing was sent
    expect(warnings).not.toHaveBeenCalled(); // two parts of the page once had the same key
    warnings.mockRestore();
  });

  it('is there when nothing was found, and when the only expense was removed', async () => {
    await add(OWNER, answer({ expenses: [] }));
    await screen.findByText(bs.add.nothingFound);
    fireEvent.click(markButton()!);
    expect(wrongReadings(ANA.id)).toMatchObject([{ expect: [] }]);
  });

  it('is there after leaving the preview, until the text changes', async () => {
    await add(OWNER, COFFEE);
    fireEvent.click(await screen.findByRole('button', { name: bs.common.cancel }));
    expect(markButton()).toBeTruthy();
    fireEvent.change(screen.getByLabelText(bs.add.text), { target: { value: 'kafa 3' } });
    expect(markButton()).toBeNull();
  });

  it('is not there for anyone else', async () => {
    await add(ANA, COFFEE);
    fireEvent.click(await screen.findByRole('button', { name: bs.common.save }));
    await screen.findByText(bs.add.savedTitle);
    expect(markButton()).toBeNull();
  });

  it('says so when the browser keeps nothing', async () => {
    await add(OWNER, answer({ expenses: [] }));
    await screen.findByText(bs.add.nothingFound);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full'); });
    fireEvent.click(markButton()!);
    expect(screen.getByText(bs.wrong.failed)).toBeTruthy();
    expect(markButton()).toBeTruthy();
    vi.restoreAllMocks();
  });
});

describe('the list on Profil', () => {
  const show = async (me: typeof ANA) => {
    localStorage.setItem(`wrong-readings:${ANA.id}`, JSON.stringify([toSentence(reading(), [row({ amount: 300 })])]));
    fakeApi({ 'GET /me': me });
    render(<SessionProvider><ProfileScreen /></SessionProvider>);
    await screen.findByRole('heading', { name: bs.profile.title });
  };
  const phone = (share: () => Promise<void>) => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    vi.stubGlobal('navigator', Object.assign(Object.create(navigator), { canShare: () => true, share }));
  };
  const downloads = () => {
    const names: string[] = [];
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} }));
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { names.push(this.download); });
    return names;
  };
  afterEach(() => vi.restoreAllMocks());

  it('is only for the owner', async () => {
    await show(ANA);
    expect(screen.queryByText(bs.wrong.title)).toBeNull();
  });

  it('downloads a file on a computer', async () => {
    const names = downloads();
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    await show(OWNER);
    fireEvent.click(screen.getByRole('button', { name: bs.wrong.download }));
    expect(names).toEqual([expect.stringMatching(/^pogresno-procitano-\d{4}-\d\d-\d\d\.json$/)]);
  });

  it('opens the share sheet on a phone', async () => {
    const names = downloads();
    const share = vi.fn<(data?: ShareData) => Promise<void>>(() => Promise.resolve());
    phone(share);
    await show(OWNER);
    fireEvent.click(screen.getByRole('button', { name: bs.wrong.download }));
    const [file] = share.mock.calls[0]![0]!.files!;
    expect(sentencesSchema.parse(JSON.parse(await file!.text()))).toHaveLength(1);
    expect(names).toEqual([]);
  });

  it('downloads on a phone that refuses to share, but not after the user closed the sheet', async () => {
    const names = downloads();
    phone(() => Promise.reject(new DOMException('', 'NotAllowedError')));
    await show(OWNER);
    fireEvent.click(screen.getByRole('button', { name: bs.wrong.download }));
    await vi.waitFor(() => expect(names).toHaveLength(1));
    phone(() => Promise.reject(new DOMException('', 'AbortError')));
    fireEvent.click(screen.getByRole('button', { name: bs.wrong.download }));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(names).toHaveLength(1);
  });

  it('is deleted only after a question', async () => {
    await show(OWNER);
    fireEvent.click(screen.getByRole('button', { name: bs.wrong.delete }));
    expect(wrongReadings(ANA.id)).toHaveLength(1);
    const dialog = await screen.findByRole('alertdialog');
    fireEvent.click([...dialog.querySelectorAll('button')].find(({ type }) => type === 'submit')!);
    expect(await screen.findByText(bs.wrong.count(0))).toBeTruthy();
    expect(wrongReadings(ANA.id)).toEqual([]);
  });
});
