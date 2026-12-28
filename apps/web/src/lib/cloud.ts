"use client";

// Accounts and sync. Everything works on the device first; signing in adds a copy in Supabase
// that only the owner can read (row level security, supabase/migrations/20261228...sql).
// Supabase code is only downloaded by people who sign in.
import type { SupabaseClient } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";
import { cleanEntry, mergeDiary, type DiaryEntry } from "./diary-model";
import { cleanRules, diaryStore, rulesStore } from "./diary";
import { addDays, localDay } from "./market-days";
import { FREE_LIMIT, getMyIndex, setMyIndex, subscribeMyIndex } from "./my-index";
import { cleanDays, daysStore } from "./streak";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** False until the Supabase keys are set: the site then says accounts are not open yet. */
export const CLOUD_READY = Boolean(URL_ && KEY);

const OWNER = "ant-owner"; // whose data is on this device
const FIRST = "ant-first-sync"; // the device's own data still has to be added to the account
const PROFILE_AT = "ant-profile-at"; // last change to my stocks or rules
export const INVITE = "ant-invite"; // an invite opened before signing in

const read = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string | null) => {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch {
    // Storage blocked: the account still works for this visit.
  }
};

export interface CloudState {
  status: "loading" | "out" | "in";
  userId: string | null;
  email: string | null;
  sync: "idle" | "saving" | "saved" | "error";
}

const START: CloudState = { status: "loading", userId: null, email: null, sync: "idle" };
let state: CloudState = START;
const listeners = new Set<() => void>();
const update = (patch: Partial<CloudState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const useCloud = () => useSyncExternalStore(subscribe, () => state, () => START);

let clientPromise: Promise<SupabaseClient> | null = null;
function client(): Promise<SupabaseClient> {
  if (!URL_ || !KEY) return Promise.reject(new Error("Accounts are not set up"));
  clientPromise ??= import("@supabase/supabase-js").then(
    ({ createClient }) => {
      // Sync has its own retry, so a failed sign-out answers at once.
      const db = createClient(URL_, KEY, { db: { retry: false } });
      db.auth.onAuthStateChange((event) => {
        // Signed out elsewhere or expired. Notes stay on the device for the next sign-in.
        if (event === "SIGNED_OUT") update({ status: "out", userId: null, email: null, sync: "idle" });
      });
      return db;
    },
    (e) => {
      clientPromise = null; // offline: try the download again next time
      throw e;
    },
  );
  return clientPromise;
}

/** Throws on a Supabase error, so callers cannot miss one. */
function ok<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

// ------------------------------------------------------------------ start and sign-in

/** Runs on every page. People who never signed in on this device download nothing. */
export async function startCloud() {
  if (state.status !== "loading") return;
  if (!CLOUD_READY || read(OWNER) === null) return update({ status: "out" });
  try {
    const { data } = await (await client()).auth.getSession();
    if (data.session) await enter(data.session.user.id, data.session.user.email ?? null);
    else update({ status: "out" });
  } catch {
    update({ status: "out" });
  }
}

export type CodeError = "wait" | "code" | "failed";

/** Email a 6-digit code. There is no password to store, forget or leak. */
export async function sendCode(email: string): Promise<CodeError | null> {
  try {
    const { error } = await (await client()).auth.signInWithOtp({ email });
    return error ? (error.status === 429 ? "wait" : "failed") : null;
  } catch {
    return "failed";
  }
}

export async function verifyCode(email: string, token: string): Promise<CodeError | null> {
  try {
    const { data, error } = await (await client()).auth.verifyOtp({ email, token, type: "email" });
    if (error || !data.user) return error?.status === 429 ? "wait" : "code";
    await enter(data.user.id, data.user.email ?? email);
    return null;
  } catch {
    return "failed";
  }
}

async function enter(userId: string, email: string | null) {
  const owner = read(OWNER);
  if (owner !== userId) {
    // Someone else's notes must never end up in this account.
    if (owner) clearDevice();
    write(OWNER, userId);
    write(FIRST, "1");
  }
  update({ status: "in", userId, email });
  watchDevice();
  await syncNow();
}

/** Remove personal data from this device. It stays in the account. */
function clearDevice() {
  applying = true;
  diaryStore.set([]);
  rulesStore.set([]);
  daysStore.set([]);
  setMyIndex([]);
  applying = false;
  for (const k of ["ant-journal", OWNER, FIRST, PROFILE_AT]) write(k, null);
}

/** Saves everything first; returns false (and stays signed in) when that fails. */
export async function signOut(): Promise<boolean> {
  if (!(await syncNow())) return false;
  const db = await client();
  // First, because signing out waits for the network: closing the tab then must leave nothing behind.
  clearDevice();
  await db.auth.signOut({ scope: "local" });
  return true;
}

export async function deleteAccount(): Promise<boolean> {
  try {
    const db = await client();
    ok(await db.rpc("delete_my_account"));
    clearDevice();
    await db.auth.signOut({ scope: "local" });
    update({ status: "out", userId: null, email: null, sync: "idle" });
    return true;
  } catch {
    return false;
  }
}

// ------------------------------------------------------------------ sync

let applying = false; // true while sync itself writes to the device
let watching = false;
let timer: ReturnType<typeof setTimeout> | undefined;

function watchDevice() {
  if (watching) return;
  watching = true;
  const changed = () => {
    if (applying || state.status !== "in") return;
    clearTimeout(timer);
    timer = setTimeout(() => void syncNow(), 1500);
  };
  const profileChanged = () => {
    if (applying) return;
    write(PROFILE_AT, new Date().toISOString());
    changed();
  };
  diaryStore.subscribe(changed);
  daysStore.subscribe(changed);
  rulesStore.subscribe(profileChanged);
  subscribeMyIndex(profileChanged);
  window.addEventListener("online", changed);
}

const PAGE = 1000; // Supabase returns at most 1,000 rows per request

async function readAll<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const out: T[] = [];
  for (;;) {
    const rows = ok(await page(out.length, out.length + PAGE - 1)) ?? [];
    out.push(...rows);
    if (rows.length < PAGE) return out;
  }
}

let running: Promise<boolean> = Promise.resolve(true);
/** One sync at a time, in order. */
export function syncNow(): Promise<boolean> {
  clearTimeout(timer);
  running = running.then(async () => {
    const userId = state.userId;
    if (!userId) return false;
    update({ sync: "saving" });
    try {
      const db = await client();
      await syncDiary(db, userId);
      await syncDays(db, userId);
      await syncProfile(db, userId);
      write(FIRST, null);
      update({ sync: "saved" });
      return true;
    } catch {
      if (state.userId === userId) {
        update({ sync: "error" });
        clearTimeout(timer);
        timer = setTimeout(() => void syncNow(), 30_000);
      }
      return false;
    }
  });
  return running;
}

/** Write to the device without starting another sync. */
function apply(fn: () => void) {
  applying = true;
  try {
    fn();
  } finally {
    applying = false;
  }
}

/** Stop when the person signed out or switched while we waited for the server. */
function still(userId: string) {
  if (state.userId !== userId || read(OWNER) !== userId) throw new Error("Account changed");
}

const COLUMNS =
  "id,day,kind,ticker,reason,mood,plan,price,market,kept,lesson,deleted,createdAt:created_at,updatedAt:updated_at";

async function syncDiary(db: SupabaseClient, userId: string) {
  const rows = await readAll((from, to) =>
    db.from("diary_entries").select(COLUMNS).eq("user_id", userId).order("id").range(from, to),
  );
  still(userId);
  const { merged, push } = mergeDiary(diaryStore.get(), rows.flatMap((r) => cleanEntry(r) ?? []));
  apply(() => diaryStore.set(merged));
  for (let i = 0; i < push.length; i += 200) {
    ok(await db.from("diary_entries").upsert(push.slice(i, i + 200).map(toRow)));
  }
}

const toRow = ({ createdAt, updatedAt, ...e }: DiaryEntry) => ({ ...e, created_at: createdAt, updated_at: updatedAt });

async function syncDays(db: SupabaseClient, userId: string) {
  const oldest = addDays(localDay(new Date()), -399); // the table keeps no more than this
  const rows = await readAll((from, to) =>
    db.from("activity_days").select("day").eq("user_id", userId).order("day").range(from, to),
  );
  still(userId);
  const there = new Set(rows.map((r) => String(r.day)));
  const mine = daysStore.get();
  apply(() => daysStore.set(cleanDays([...mine, ...there])));
  // A day from a device whose clock was ahead would be refused, and block every later sync.
  const newest = addDays(new Date().toISOString().slice(0, 10), 1);
  const push = mine.filter((d) => !there.has(d) && d >= oldest && d <= newest).map((day) => ({ day }));
  if (push.length) ok(await db.from("activity_days").upsert(push, { onConflict: "user_id,day", ignoreDuplicates: true }));
}

async function syncProfile(db: SupabaseClient, userId: string) {
  const remote = ok(await db.from("users").select("watchlist,rules,profile_at").eq("id", userId).single());
  still(userId);
  const localAt = read(PROFILE_AT);
  const first = read(FIRST) !== null;
  const remoteAt = remote?.profile_at as string | null;
  const theirs = { index: (remote?.watchlist ?? []) as string[], rules: cleanRules(remote?.rules) };
  let mine = { index: getMyIndex(), rules: rulesStore.get() };

  if (first && remoteAt) {
    // New device joining an account: keep both sides.
    mine = {
      index: [...new Set([...theirs.index, ...mine.index])].slice(0, Math.max(FREE_LIMIT, theirs.index.length)),
      rules: cleanRules([...theirs.rules, ...mine.rules]),
    };
  } else if (remoteAt && (!localAt || Date.parse(remoteAt) >= Date.parse(localAt))) {
    mine = theirs;
  }
  apply(() => {
    if (mine.index.join() !== getMyIndex().join()) setMyIndex(mine.index);
    if (mine.rules.join("\n") !== rulesStore.get().join("\n")) rulesStore.set(mine.rules);
  });
  if (mine === theirs) return write(PROFILE_AT, remoteAt);
  const at = first || !localAt ? new Date().toISOString() : localAt;
  ok(await db.from("users").update({ watchlist: mine.index, rules: mine.rules, profile_at: at }).eq("id", userId));
  // Keep a change made while we were saving marked as newer.
  if (read(PROFILE_AT) === localAt) write(PROFILE_AT, at);
}

// ------------------------------------------------------------------ friends, name, email

export interface Friend {
  id: string;
  name: string | null;
  joinedByMe: boolean;
  days: Set<string>;
}

export interface Account {
  name: string | null;
  inviteCode: string;
  friends: Friend[];
  morningEmail: boolean;
}

export async function loadAccount(): Promise<Account> {
  const db = await client();
  const userId = state.userId;
  if (!userId) throw new Error("Signed out");
  const [profile, invite, friends, email] = await Promise.all([
    db.from("users").select("display_name").eq("id", userId).single(),
    db.from("invites").select("code").eq("user_id", userId).single(),
    db.rpc("my_friends"),
    db.from("email_subscriptions").select("active").eq("user_id", userId).maybeSingle(),
  ]);
  const list = (ok(friends) ?? []) as { friend_id: string; name: string | null; joined_by_me: boolean }[];
  const since = addDays(localDay(new Date()), -399);
  const days = list.length
    ? await readAll((from, to) =>
        db.from("activity_days").select("user_id,day").in("user_id", list.map((f) => f.friend_id)).gte("day", since)
          .order("user_id").order("day").range(from, to),
      )
    : [];
  return {
    name: ok(profile)?.display_name ?? null,
    inviteCode: ok(invite)?.code ?? "",
    morningEmail: ok(email)?.active ?? false,
    friends: list.map((f) => ({
      id: f.friend_id,
      name: f.name,
      joinedByMe: f.joined_by_me,
      days: new Set(days.filter((d) => d.user_id === f.friend_id).map((d) => String(d.day))),
    })),
  };
}

export async function saveName(name: string) {
  ok(await (await client()).from("users").update({ display_name: name.trim().slice(0, 24) || null }).eq("id", state.userId ?? ""));
}

export async function setMorningEmail(wanted: boolean, lang: string) {
  ok(await (await client()).rpc("set_morning_email", { wanted, lang }));
}

export type InviteResult = "ok" | "already" | "self" | "not_found" | "full" | "signed_out";
export async function acceptInvite(code: string): Promise<InviteResult> {
  return ok(await (await client()).rpc("accept_invite", { invite_code: code })) as InviteResult;
}

export async function removeFriend(friendId: string) {
  const [a, b] = [state.userId ?? "", friendId].sort();
  ok(await (await client()).from("friendships").delete().eq("user_a", a).eq("user_b", b));
}
