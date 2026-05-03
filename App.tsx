import {
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useState,
} from "react";

type PageId =
  | "today"
  | "habits"
  | "insights"
  | "reminders"
  | "coach"
  | "journal"
  | "social"
  | "rewards"
  | "planner"
  | "tools"
  | "privacy"
  | "profile";

type ScheduleMode = "daily" | "weekly" | "custom" | "alternate";
type TargetType = "binary" | "quantity" | "time";
type MotivationMode = "solo" | "social" | "gamified";
type PrivacyMode = "private" | "friends" | "discoverable";

type Profile = {
  name: string;
  age: number;
  pronouns: string;
  focusGoal: string;
  blocker: string;
  wakeTime: string;
  sleepTime: string;
  privacyMode: PrivacyMode;
  moodBaseline: string;
  currentMood: string;
  timezone: string;
  notificationLimit: number;
  theme: string;
  vacationUntil: string;
  socialDiscovery: boolean;
  gamificationEnabled: boolean;
};

type Reminder = {
  id: string;
  time: string;
  days: number[];
  smart: boolean;
  enabled: boolean;
  snoozedUntil?: string;
};

type Habit = {
  id: string;
  name: string;
  icon: string;
  category: string;
  schedule: ScheduleMode;
  timesPerWeek: number;
  customDays: number[];
  targetType: TargetType;
  target: number;
  unit: string;
  paused: boolean;
  vacationUntil: string;
  graceDays: number;
  freezeTokens: number;
  difficulty: number;
  motivationMode: MotivationMode;
  reminders: Reminder[];
  stackAfter: string;
  locationHint: string;
  color: string;
  createdAt: string;
};

type HabitLog = {
  id: string;
  habitId: string;
  date: string;
  value: number;
  completed: boolean;
  skipped: boolean;
  note: string;
  createdAt: string;
  source: string;
};

type JournalEntry = {
  id: string;
  date: string;
  title: string;
  body: string;
  mood: string;
  tags: string;
};

type Task = {
  id: string;
  title: string;
  date: string;
  done: boolean;
  habitId: string;
  focusMinutes: number;
  createdAt: string;
};

type UserAccount = {
  id: string;
  username: string;
  password: string;
  profile: Profile;
  habits: Habit[];
  logs: HabitLog[];
  journal: JournalEntry[];
  tasks: Task[];
  friends: string[];
  xp: number;
  level: number;
  createdAt: string;
};

type Challenge = {
  id: string;
  title: string;
  ownerId: string;
  participantIds: string[];
  habitId: string;
  goal: string;
  createdAt: string;
  endsAt: string;
};

type Store = {
  users: UserAccount[];
  activeUserId: string | null;
  challenges: Challenge[];
};

type HabitTemplate = {
  name: string;
  icon: string;
  category: string;
  targetType: TargetType;
  target: number;
  unit: string;
  schedule: ScheduleMode;
  timesPerWeek: number;
  customDays: number[];
  color: string;
  reminderTime: string;
};

type OnboardingInput = {
  name: string;
  username: string;
  password: string;
  age: string;
  pronouns: string;
  focusGoal: string;
  blocker: string;
  wakeTime: string;
  sleepTime: string;
  privacyMode: PrivacyMode;
  moodBaseline: string;
};

type Stats = {
  completion: number;
  consistency: number;
  currentStreak: number;
  bestStreak: number;
  bestDay: string;
  worstDay: string;
  failurePattern: string;
  lifetime: number;
  rollingAverage: number;
  heatmap: { date: string; score: number }[];
  weekTrend: number[];
  monthTrend: number[];
};

type Achievement = {
  id: string;
  title: string;
  detail: string;
  check: (user: UserAccount, stats: Stats) => boolean;
};

type SpeechRecognitionConstructor = new () => {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  onresult: ((event: { results: { [key: number]: { [key: number]: { transcript: string } } } }) => void) | null;
  onerror: (() => void) | null;
};

const STORAGE_KEY = "viraj.translucent.habit.tracker.v1";
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const PAGE_LABELS: { id: PageId; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "habits", label: "Habits" },
  { id: "insights", label: "Insights" },
  { id: "reminders", label: "Reminders" },
  { id: "coach", label: "Coach" },
  { id: "journal", label: "Journal" },
  { id: "social", label: "Social" },
  { id: "rewards", label: "Rewards" },
  { id: "planner", label: "Planner" },
  { id: "tools", label: "Tools" },
  { id: "privacy", label: "Privacy" },
  { id: "profile", label: "Profile" },
];

const HABIT_TEMPLATES: HabitTemplate[] = [
  { name: "Morning mobility", icon: "FIT", category: "Fitness", targetType: "time", target: 10, unit: "min", schedule: "daily", timesPerWeek: 7, customDays: [0, 1, 2, 3, 4, 5, 6], color: "cyan", reminderTime: "07:30" },
  { name: "Deep study block", icon: "STD", category: "Study", targetType: "time", target: 30, unit: "min", schedule: "weekly", timesPerWeek: 5, customDays: [1, 2, 3, 4, 5], color: "violet", reminderTime: "18:00" },
  { name: "Sleep wind down", icon: "SLP", category: "Sleep", targetType: "binary", target: 1, unit: "done", schedule: "daily", timesPerWeek: 7, customDays: [0, 1, 2, 3, 4, 5, 6], color: "blue", reminderTime: "22:00" },
  { name: "Water target", icon: "H2O", category: "Health", targetType: "quantity", target: 8, unit: "glasses", schedule: "daily", timesPerWeek: 7, customDays: [0, 1, 2, 3, 4, 5, 6], color: "sky", reminderTime: "10:00" },
  { name: "Journal check-in", icon: "JRN", category: "Mindfulness", targetType: "binary", target: 1, unit: "entry", schedule: "alternate", timesPerWeek: 4, customDays: [1, 3, 5], color: "fuchsia", reminderTime: "20:30" },
  { name: "Pomodoro focus", icon: "POM", category: "Productivity", targetType: "time", target: 25, unit: "min", schedule: "custom", timesPerWeek: 5, customDays: [1, 2, 3, 4, 5], color: "indigo", reminderTime: "09:00" },
];

const ACHIEVEMENTS: Achievement[] = [
  { id: "first-log", title: "First signal", detail: "Log any habit once.", check: (_user, stats) => stats.lifetime > 0 },
  { id: "streak-3", title: "Three day thread", detail: "Reach a three day streak.", check: (_user, stats) => stats.currentStreak >= 3 },
  { id: "builder-5", title: "Habit builder", detail: "Create five habits.", check: (user) => user.habits.length >= 5 },
  { id: "journal-3", title: "Reflective loop", detail: "Write three journal notes.", check: (user) => user.journal.length >= 3 },
  { id: "level-3", title: "Level three glow", detail: "Reach level three.", check: (user) => user.level >= 3 },
];

const defaultOnboarding: OnboardingInput = {
  name: "",
  username: "",
  password: "",
  age: "",
  pronouns: "",
  focusGoal: "Build consistency",
  blocker: "",
  wakeTime: "07:00",
  sleepTime: "23:00",
  privacyMode: "friends",
  moodBaseline: "steady",
};

function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function uid(prefix = "id") {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function dateKey(input: Date | string = new Date()) {
  const date = typeof input === "string" ? new Date(`${input}T12:00:00`) : new Date(input);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

function addDays(key: string, amount: number) {
  const date = new Date(`${key}T12:00:00`);
  date.setDate(date.getDate() + amount);
  return dateKey(date);
}

function daysBetween(start: string, end: string) {
  const one = new Date(`${start}T12:00:00`).getTime();
  const two = new Date(`${end}T12:00:00`).getTime();
  return Math.round((two - one) / 86_400_000);
}

function formatDateLabel(key: string) {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(`${key}T12:00:00`));
}

function emptyStore(): Store {
  return { users: [], activeUserId: null, challenges: [] };
}

function loadStore(): Store {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as Store;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      activeUserId: parsed.activeUserId ?? null,
      challenges: Array.isArray(parsed.challenges) ? parsed.challenges : [],
    };
  } catch {
    return emptyStore();
  }
}

function saveStore(store: Store) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function normalizeUsername(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, "-");
}

function createAccount(input: OnboardingInput): UserAccount {
  const now = new Date().toISOString();
  return {
    id: uid("user"),
    username: normalizeUsername(input.username),
    password: input.password,
    profile: {
      name: input.name.trim(),
      age: Number(input.age) || 18,
      pronouns: input.pronouns.trim(),
      focusGoal: input.focusGoal,
      blocker: input.blocker.trim(),
      wakeTime: input.wakeTime,
      sleepTime: input.sleepTime,
      privacyMode: input.privacyMode,
      moodBaseline: input.moodBaseline,
      currentMood: input.moodBaseline,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      notificationLimit: 2,
      theme: "aurora",
      vacationUntil: "",
      socialDiscovery: input.privacyMode === "discoverable",
      gamificationEnabled: true,
    },
    habits: [],
    logs: [],
    journal: [],
    tasks: [],
    friends: [],
    xp: 0,
    level: 1,
    createdAt: now,
  };
}

function habitFromTemplate(template: HabitTemplate): Habit {
  return {
    id: uid("habit"),
    name: template.name,
    icon: template.icon,
    category: template.category,
    schedule: template.schedule,
    timesPerWeek: template.timesPerWeek,
    customDays: template.customDays,
    targetType: template.targetType,
    target: template.target,
    unit: template.unit,
    paused: false,
    vacationUntil: "",
    graceDays: 2,
    freezeTokens: 1,
    difficulty: 2,
    motivationMode: "solo",
    reminders: [{ id: uid("reminder"), time: template.reminderTime, days: template.customDays.length ? template.customDays : [0, 1, 2, 3, 4, 5, 6], smart: false, enabled: true }],
    stackAfter: "",
    locationHint: "",
    color: template.color,
    createdAt: new Date().toISOString(),
  };
}

function isHabitDue(user: UserAccount, habit: Habit, key: string) {
  if (habit.paused) return false;
  if (user.profile.vacationUntil && key <= user.profile.vacationUntil) return false;
  if (habit.vacationUntil && key <= habit.vacationUntil) return false;
  const day = new Date(`${key}T12:00:00`).getDay();
  if (habit.schedule === "daily") return true;
  if (habit.schedule === "custom") return habit.customDays.includes(day);
  if (habit.schedule === "weekly") return habit.customDays.length ? habit.customDays.includes(day) : true;
  return Math.abs(daysBetween(dateKey(habit.createdAt), key)) % 2 === 0;
}

function logForHabit(user: UserAccount, habitId: string, key = dateKey()) {
  return user.logs.find((log) => log.habitId === habitId && log.date === key);
}

function isLogComplete(habit: Habit, log?: HabitLog) {
  if (!log || log.skipped) return false;
  return log.completed || log.value >= habit.target;
}

function progressForHabit(user: UserAccount, habit: Habit, key = dateKey()) {
  const log = logForHabit(user, habit.id, key);
  const value = log?.value ?? 0;
  const completed = isLogComplete(habit, log);
  return {
    log,
    value,
    completed,
    skipped: Boolean(log?.skipped),
    percent: habit.targetType === "binary" ? (completed ? 100 : 0) : clamp((value / habit.target) * 100, 0, 100),
  };
}

function dayCompletion(user: UserAccount, key: string) {
  const due = user.habits.filter((habit) => isHabitDue(user, habit, key));
  const accountable = due.filter((habit) => !logForHabit(user, habit.id, key)?.skipped);
  if (!accountable.length) return 0;
  const done = accountable.filter((habit) => isLogComplete(habit, logForHabit(user, habit.id, key))).length;
  return done / accountable.length;
}

function habitStreak(user: UserAccount, habit: Habit) {
  let streak = 0;
  let grace = habit.graceDays;
  let freeze = habit.freezeTokens;
  for (let offset = 0; offset < 180; offset += 1) {
    const key = addDays(dateKey(), -offset);
    if (!isHabitDue(user, habit, key)) continue;
    const log = logForHabit(user, habit.id, key);
    if (isLogComplete(habit, log) || log?.skipped) {
      streak += 1;
      continue;
    }
    if (grace > 0) {
      grace -= 1;
      streak += 1;
      continue;
    }
    if (freeze > 0) {
      freeze -= 1;
      streak += 1;
      continue;
    }
    break;
  }
  return streak;
}

function calculateStats(user: UserAccount): Stats {
  const today = dateKey();
  const heatmap = Array.from({ length: 42 }, (_, index) => {
    const date = addDays(today, index - 41);
    return { date, score: dayCompletion(user, date) };
  });
  const last30 = heatmap.slice(-30);
  const completion = last30.length ? Math.round((last30.reduce((sum, day) => sum + day.score, 0) / last30.length) * 100) : 0;
  const consistency = Math.round((heatmap.filter((day) => day.score >= 0.8).length / heatmap.length) * 100);
  let currentStreak = 0;
  for (let offset = 0; offset < 180; offset += 1) {
    const score = dayCompletion(user, addDays(today, -offset));
    if (score >= 0.8) currentStreak += 1;
    else break;
  }
  let bestStreak = 0;
  let running = 0;
  for (let offset = 179; offset >= 0; offset -= 1) {
    const score = dayCompletion(user, addDays(today, -offset));
    if (score >= 0.8) running += 1;
    else running = 0;
    bestStreak = Math.max(bestStreak, running);
  }
  const dayBuckets = DAYS.map((label, index) => {
    const days = Array.from({ length: 56 }, (_, offset) => addDays(today, -offset)).filter((key) => new Date(`${key}T12:00:00`).getDay() === index);
    const average = days.length ? days.reduce((sum, key) => sum + dayCompletion(user, key), 0) / days.length : 0;
    return { label, average };
  });
  const sortedDays = [...dayBuckets].sort((a, b) => b.average - a.average);
  const missedByCategory = new Map<string, number>();
  user.habits.forEach((habit) => {
    for (let offset = 0; offset < 30; offset += 1) {
      const key = addDays(today, -offset);
      if (!isHabitDue(user, habit, key)) continue;
      const log = logForHabit(user, habit.id, key);
      if (!isLogComplete(habit, log) && !log?.skipped) missedByCategory.set(habit.category, (missedByCategory.get(habit.category) ?? 0) + 1);
    }
  });
  const failurePattern = [...missedByCategory.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "No clear pattern yet";
  return {
    completion,
    consistency,
    currentStreak,
    bestStreak,
    bestDay: sortedDays[0]?.label ?? "None",
    worstDay: sortedDays.at(-1)?.label ?? "None",
    failurePattern,
    lifetime: user.logs.filter((log) => {
      const habit = user.habits.find((item) => item.id === log.habitId);
      return habit ? isLogComplete(habit, log) : log.completed;
    }).length,
    rollingAverage: Math.round((heatmap.slice(-7).reduce((sum, day) => sum + day.score, 0) / 7) * 100),
    heatmap,
    weekTrend: heatmap.slice(-7).map((day) => Math.round(day.score * 100)),
    monthTrend: [0, 1, 2, 3].map((week) => {
      const days = heatmap.slice(week * 7, week * 7 + 7);
      return Math.round((days.reduce((sum, day) => sum + day.score, 0) / Math.max(days.length, 1)) * 100);
    }),
  };
}

function earnedAchievements(user: UserAccount, stats: Stats) {
  return ACHIEVEMENTS.filter((achievement) => achievement.check(user, stats));
}

function nextLevelFromXp(xp: number) {
  return Math.max(1, Math.floor(xp / 120) + 1);
}

function downloadFile(content: string, fileName: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

function AppBackground({ children }: { children: ReactNode }) {
  return (
    <div className="app-bg min-h-screen overflow-hidden text-white">
      <div className="grain" aria-hidden="true" />
      <div className="aurora aurora-a" aria-hidden="true" />
      <div className="aurora aurora-b" aria-hidden="true" />
      <div className="aurora aurora-c" aria-hidden="true" />
      {children}
    </div>
  );
}

function SplashScreen() {
  return (
    <AppBackground>
      <main className="relative z-10 flex min-h-screen items-center justify-center px-6">
        <section className="w-full max-w-md text-center">
          <div className="mx-auto mb-8 h-28 w-28 rounded-[2.2rem] border border-white/25 bg-white/10 shadow-[0_0_90px_rgba(34,211,238,0.35)] backdrop-blur-3xl fluid-morph" />
          <p className="text-xs uppercase tracking-[0.45em] text-cyan-100/70">Translucent Habit System</p>
          <h1 className="mt-5 text-4xl font-semibold tracking-tight text-white chromatic">Viraj Flow</h1>
          <p className="mt-4 text-lg text-white/80">the website was made by Viraj Jaint.</p>
          <p className="mx-auto mt-6 max-w-xs text-sm leading-6 text-white/55">Glassmorphism, fluid morphing, refraction, and soft iridescent lighting shaped for fast habit logging.</p>
        </section>
      </main>
    </AppBackground>
  );
}

function GlassPanel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={cx("glass-surface caustic", className)}>{children}</section>;
}

function SectionHeader({ eyebrow, title, body }: { eyebrow: string; title: string; body: string }) {
  return (
    <div className="space-y-2">
      <p className="text-xs uppercase tracking-[0.28em] text-cyan-100/55">{eyebrow}</p>
      <h2 className="text-3xl font-semibold tracking-tight text-white">{title}</h2>
      <p className="text-sm leading-6 text-white/60">{body}</p>
    </div>
  );
}

function FieldLabel({ children }: { children: ReactNode }) {
  return <label className="text-xs font-medium uppercase tracking-[0.2em] text-white/45">{children}</label>;
}

function AuthScreen({ store, onCreate, onLogin }: { store: Store; onCreate: (input: OnboardingInput) => string; onLogin: (username: string, password: string) => string }) {
  const [mode, setMode] = useState<"create" | "login">("create");
  const [form, setForm] = useState<OnboardingInput>(defaultOnboarding);
  const [login, setLogin] = useState({ username: "", password: "" });
  const [message, setMessage] = useState("");
  const updateForm = (key: keyof OnboardingInput, value: string) => setForm((current) => ({ ...current, [key]: value }));
  const submitCreate = (event: FormEvent) => {
    event.preventDefault();
    setMessage(onCreate(form));
  };
  const submitLogin = (event: FormEvent) => {
    event.preventDefault();
    setMessage(onLogin(login.username, login.password));
  };
  return (
    <AppBackground>
      <main className="relative z-10 mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center px-4 py-8">
        <section className="mb-8 space-y-4 text-center">
          <div className="mx-auto h-20 w-20 rounded-[1.8rem] border border-white/25 bg-white/10 shadow-[0_0_70px_rgba(124,58,237,0.35)] backdrop-blur-3xl fluid-morph" />
          <p className="text-xs uppercase tracking-[0.35em] text-cyan-100/60">Viraj Flow</p>
          <h1 className="text-4xl font-semibold tracking-tight">Start from your real life</h1>
          <p className="mx-auto max-w-md text-sm leading-6 text-white/60">A translucent social habit tracker built around ultra-fast logging, flexible scheduling, private notes, smart insights, and local mobile storage.</p>
        </section>
        <GlassPanel className="p-4 sm:p-5">
          <div className="mb-5 grid grid-cols-2 gap-2 rounded-2xl bg-white/[0.06] p-1">
            <button className={cx("tab-button", mode === "create" && "tab-active")} onClick={() => setMode("create")}>Create account</button>
            <button className={cx("tab-button", mode === "login" && "tab-active")} onClick={() => setMode("login")}>Login</button>
          </div>
          {mode === "create" ? (
            <form className="space-y-4" onSubmit={submitCreate}>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-2"><FieldLabel>Name</FieldLabel><input className="glass-field" value={form.name} onChange={(event) => updateForm("name", event.target.value)} required placeholder="Your name" /></div>
                <div className="space-y-2"><FieldLabel>Age</FieldLabel><input className="glass-field" type="number" min="8" value={form.age} onChange={(event) => updateForm("age", event.target.value)} required placeholder="Age" /></div>
                <div className="space-y-2"><FieldLabel>Username</FieldLabel><input className="glass-field" value={form.username} onChange={(event) => updateForm("username", event.target.value)} required placeholder="future login" /></div>
                <div className="space-y-2"><FieldLabel>Password</FieldLabel><input className="glass-field" type="password" minLength={4} value={form.password} onChange={(event) => updateForm("password", event.target.value)} required placeholder="local password" /></div>
                <div className="space-y-2"><FieldLabel>Pronouns</FieldLabel><input className="glass-field" value={form.pronouns} onChange={(event) => updateForm("pronouns", event.target.value)} placeholder="Optional" /></div>
                <div className="space-y-2"><FieldLabel>Primary goal</FieldLabel><select className="glass-field" value={form.focusGoal} onChange={(event) => updateForm("focusGoal", event.target.value)}><option>Build consistency</option><option>Fitness</option><option>Study</option><option>Sleep</option><option>Deep work</option><option>Mood balance</option></select></div>
                <div className="space-y-2"><FieldLabel>Wake time</FieldLabel><input className="glass-field" type="time" value={form.wakeTime} onChange={(event) => updateForm("wakeTime", event.target.value)} /></div>
                <div className="space-y-2"><FieldLabel>Sleep time</FieldLabel><input className="glass-field" type="time" value={form.sleepTime} onChange={(event) => updateForm("sleepTime", event.target.value)} /></div>
                <div className="space-y-2"><FieldLabel>Mood baseline</FieldLabel><select className="glass-field" value={form.moodBaseline} onChange={(event) => updateForm("moodBaseline", event.target.value)}><option>steady</option><option>energized</option><option>stressed</option><option>low</option><option>focused</option></select></div>
                <div className="space-y-2"><FieldLabel>Privacy</FieldLabel><select className="glass-field" value={form.privacyMode} onChange={(event) => updateForm("privacyMode", event.target.value as PrivacyMode)}><option value="private">Private</option><option value="friends">Friends only</option><option value="discoverable">Discoverable</option></select></div>
              </div>
              <div className="space-y-2"><FieldLabel>What usually gets in the way?</FieldLabel><textarea className="glass-field min-h-24" value={form.blocker} onChange={(event) => updateForm("blocker", event.target.value)} placeholder="Low energy, missed reminders, too many steps..." /></div>
              <button className="primary-button w-full" type="submit">Create my local account</button>
            </form>
          ) : (
            <form className="space-y-4" onSubmit={submitLogin}>
              <div className="space-y-2"><FieldLabel>Username</FieldLabel><input className="glass-field" value={login.username} onChange={(event) => setLogin((current) => ({ ...current, username: event.target.value }))} required /></div>
              <div className="space-y-2"><FieldLabel>Password</FieldLabel><input className="glass-field" type="password" value={login.password} onChange={(event) => setLogin((current) => ({ ...current, password: event.target.value }))} required /></div>
              <button className="primary-button w-full" type="submit">Login and continue</button>
              <p className="text-center text-xs text-white/45">Saved local accounts on this device: {store.users.length}</p>
            </form>
          )}
          {message ? <p className="mt-4 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 text-sm text-cyan-50/80">{message}</p> : null}
        </GlassPanel>
      </main>
    </AppBackground>
  );
}

function AppShell({ user, page, online, children, onPage, onLogout, onOpenCreate }: { user: UserAccount; page: PageId; online: boolean; children: ReactNode; onPage: (page: PageId) => void; onLogout: () => void; onOpenCreate: () => void }) {
  const firstName = user.profile.name.split(" ")[0] || user.username;
  return (
    <AppBackground>
      <div className="relative z-10 mx-auto min-h-screen w-full max-w-xl px-4 pb-32 pt-4">
        <header className="sticky top-3 z-30 mb-5 rounded-[1.75rem] border border-white/12 bg-slate-950/35 px-4 py-3 shadow-2xl shadow-black/20 backdrop-blur-3xl">
          <div className="flex items-center justify-between gap-3">
            <button className="text-left" onClick={() => onPage("today")}><p className="text-xs uppercase tracking-[0.28em] text-cyan-100/50">Viraj Flow</p><h1 className="text-lg font-semibold tracking-tight text-white">Hi, {firstName}</h1></button>
            <div className="flex items-center gap-2"><span className={cx("status-dot", online ? "bg-emerald-300" : "bg-amber-300")} /><button className="small-glass-button" onClick={onLogout}>Logout</button></div>
          </div>
        </header>
        <main className="space-y-5">{children}</main>
        <button className="fab pressable" onClick={onOpenCreate} aria-label="Add habit">+</button>
        <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-xl px-3 pb-3"><div className="glass-nav flex gap-2 overflow-x-auto p-2">{PAGE_LABELS.map((item) => <button key={item.id} className={cx("nav-pill", page === item.id && "nav-pill-active")} onClick={() => onPage(item.id)}>{item.label}</button>)}</div></nav>
      </div>
    </AppBackground>
  );
}

function Metric({ label, value, hint }: { label: string; value: string; hint: string }) {
  return <div className="rounded-[1.35rem] border border-white/10 bg-white/[0.055] p-4"><p className="text-xs uppercase tracking-[0.2em] text-white/40">{label}</p><p className="mt-2 text-2xl font-semibold text-white">{value}</p><p className="mt-1 text-xs text-white/45">{hint}</p></div>;
}

function HabitTile({ user, habit, onLog, onUpdateHabit, compact = false }: { user: UserAccount; habit: Habit; onLog: (habitId: string, action: "complete" | "increment" | "skip", amount?: number, note?: string) => void; onUpdateHabit?: (habitId: string, patch: Partial<Habit>) => void; compact?: boolean }) {
  const progress = progressForHabit(user, habit);
  const step = habit.targetType === "time" ? 5 : 1;
  const streak = habitStreak(user, habit);
  return (
    <GlassPanel className={cx("p-4", compact && "p-3")}>
      <div className="flex items-start gap-3">
        <div className={cx("habit-icon", `tone-${habit.color}`)}>{habit.icon.slice(0, 3).toUpperCase()}</div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2"><div><h3 className="font-semibold tracking-tight text-white">{habit.name}</h3><p className="text-xs text-white/45">{habit.category} - {habit.schedule} - streak {streak}</p></div><span className="rounded-full border border-white/10 bg-white/[0.06] px-2 py-1 text-xs text-white/55">{Math.round(progress.percent)}%</span></div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-cyan-300 via-blue-400 to-violet-400" style={{ width: `${progress.percent}%` }} /></div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {habit.targetType === "binary" ? <button className={cx("glass-button pressable", progress.completed && "is-complete")} onClick={() => onLog(habit.id, "complete")}>{progress.completed ? "Logged" : "Done"}</button> : <button className="glass-button pressable" onClick={() => onLog(habit.id, "increment", step)}>+{step} {habit.unit}</button>}
            <button className="glass-button pressable" onClick={() => onLog(habit.id, "skip", 0, "Skipped without punishment")}>{progress.skipped ? "Skipped" : "Skip"}</button>
            <span className="text-xs text-white/45">{habit.targetType === "binary" ? (progress.completed ? "Complete today" : "Waiting") : `${progress.value}/${habit.target} ${habit.unit}`}</span>
          </div>
          {onUpdateHabit ? <div className="mt-3 flex flex-wrap gap-2"><button className="small-glass-button" onClick={() => onUpdateHabit(habit.id, { paused: !habit.paused })}>{habit.paused ? "Resume" : "Pause"}</button><button className="small-glass-button" onClick={() => onUpdateHabit(habit.id, { graceDays: habit.graceDays + 1 })}>Add grace day</button><button className="small-glass-button" onClick={() => onUpdateHabit(habit.id, { freezeTokens: habit.freezeTokens + 1 })}>Add freeze</button></div> : null}
        </div>
      </div>
    </GlassPanel>
  );
}

function TodayPage({ user, stats, onLog, onAddTemplate, onOpenCreate, onUpdateProfile }: { user: UserAccount; stats: Stats; onLog: (habitId: string, action: "complete" | "increment" | "skip", amount?: number, note?: string) => void; onAddTemplate: (template: HabitTemplate) => void; onOpenCreate: () => void; onUpdateProfile: (patch: Partial<Profile>) => void }) {
  const due = user.habits.filter((habit) => isHabitDue(user, habit, dateKey()));
  const completeCount = due.filter((habit) => progressForHabit(user, habit).completed).length;
  return (
    <>
      <section className="space-y-4 py-4"><p className="text-xs uppercase tracking-[0.32em] text-cyan-100/55">Translucent dashboard</p><h2 className="text-5xl font-semibold tracking-[-0.06em] text-white">Fast habits, soft edges.</h2><p className="max-w-md text-sm leading-6 text-white/60">One-tap logging, flexible habit logic, smart insights, and social accountability are saved privately on this device.</p></section>
      <GlassPanel className="p-4"><div className="grid grid-cols-3 gap-2"><Metric label="Today" value={`${completeCount}/${due.length}`} hint="due done" /><Metric label="Streak" value={`${stats.currentStreak}`} hint="non-punishing" /><Metric label="Score" value={`${stats.completion}%`} hint="30 day" /></div></GlassPanel>
      <GlassPanel className="p-4"><div className="flex items-center justify-between gap-3"><div><h3 className="font-semibold text-white">Mood quick save</h3><p className="text-xs text-white/45">Used for habit vs mood correlation.</p></div><select className="glass-field max-w-36" value={user.profile.currentMood} onChange={(event) => onUpdateProfile({ currentMood: event.target.value })}><option>steady</option><option>energized</option><option>stressed</option><option>low</option><option>focused</option></select></div></GlassPanel>
      <div className="space-y-3"><SectionHeader eyebrow="One tap" title="Due now" body="Binary, quantity, and time-based habits respond instantly with a soft ripple press." />{due.length ? due.map((habit) => <HabitTile key={habit.id} user={user} habit={habit} onLog={onLog} />) : <GlassPanel className="p-5 text-center"><p className="text-lg font-semibold">No habits due yet.</p><p className="mt-2 text-sm text-white/55">Create a custom habit or use a template to start from scratch.</p><button className="primary-button mt-4" onClick={onOpenCreate}>Create habit</button></GlassPanel>}</div>
      <div className="space-y-3"><SectionHeader eyebrow="Quick add" title="Templates in two taps" body="Pick a template and it appears in today's flow with reminders already prepared." /><div className="grid grid-cols-2 gap-3">{HABIT_TEMPLATES.slice(0, 4).map((template) => <button key={template.name} className="glass-surface pressable p-4 text-left" onClick={() => onAddTemplate(template)}><span className={cx("habit-icon mb-3", `tone-${template.color}`)}>{template.icon}</span><span className="block font-semibold text-white">{template.name}</span><span className="mt-1 block text-xs text-white/45">{template.category} - {template.target} {template.unit}</span></button>)}</div></div>
    </>
  );
}

function CreateHabitSheet({ open, onClose, onCreate }: { open: boolean; onClose: () => void; onCreate: (habit: Habit) => void }) {
  const [draft, setDraft] = useState({ name: "", icon: "NEW", category: "Personal", schedule: "daily" as ScheduleMode, timesPerWeek: 7, targetType: "binary" as TargetType, target: 1, unit: "done", reminderTime: "08:00", color: "cyan" });
  const [days, setDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  if (!open) return null;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onCreate({ id: uid("habit"), name: draft.name.trim(), icon: draft.icon.trim() || "NEW", category: draft.category.trim() || "Personal", schedule: draft.schedule, timesPerWeek: clamp(Number(draft.timesPerWeek) || 1, 1, 7), customDays: days, targetType: draft.targetType, target: clamp(Number(draft.target) || 1, 1, 999), unit: draft.unit.trim() || "done", paused: false, vacationUntil: "", graceDays: 2, freezeTokens: 1, difficulty: 2, motivationMode: "solo", reminders: [{ id: uid("reminder"), time: draft.reminderTime, days, smart: false, enabled: true }], stackAfter: "", locationHint: "", color: draft.color, createdAt: new Date().toISOString() });
    setDraft({ name: "", icon: "NEW", category: "Personal", schedule: "daily", timesPerWeek: 7, targetType: "binary", target: 1, unit: "done", reminderTime: "08:00", color: "cyan" });
    setDays([0, 1, 2, 3, 4, 5, 6]);
    onClose();
  };
  const updateDraft = (key: keyof typeof draft, value: string | number) => setDraft((current) => ({ ...current, [key]: value }));
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 px-3 pb-3 backdrop-blur-md">
      <form className="glass-surface max-h-[88vh] w-full max-w-xl overflow-y-auto p-5" onSubmit={submit}>
        <div className="mb-5 flex items-start justify-between gap-4"><div><p className="text-xs uppercase tracking-[0.25em] text-cyan-100/50">Custom habit creation</p><h2 className="mt-2 text-2xl font-semibold">Build a flexible habit</h2></div><button type="button" className="small-glass-button" onClick={onClose}>Close</button></div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2"><FieldLabel>Name</FieldLabel><input className="glass-field" value={draft.name} onChange={(event) => updateDraft("name", event.target.value)} required placeholder="Read, train, meditate..." /></div>
          <div className="space-y-2"><FieldLabel>Icon text</FieldLabel><input className="glass-field" maxLength={4} value={draft.icon} onChange={(event) => updateDraft("icon", event.target.value.toUpperCase())} /></div>
          <div className="space-y-2"><FieldLabel>Category</FieldLabel><input className="glass-field" value={draft.category} onChange={(event) => updateDraft("category", event.target.value)} /></div>
          <div className="space-y-2"><FieldLabel>Schedule</FieldLabel><select className="glass-field" value={draft.schedule} onChange={(event) => updateDraft("schedule", event.target.value as ScheduleMode)}><option value="daily">Daily</option><option value="weekly">X times per week</option><option value="custom">Custom days</option><option value="alternate">Alternate days</option></select></div>
          <div className="space-y-2"><FieldLabel>Times per week</FieldLabel><input className="glass-field" type="number" min="1" max="7" value={draft.timesPerWeek} onChange={(event) => updateDraft("timesPerWeek", Number(event.target.value))} /></div>
          <div className="space-y-2"><FieldLabel>Tracking type</FieldLabel><select className="glass-field" value={draft.targetType} onChange={(event) => updateDraft("targetType", event.target.value as TargetType)}><option value="binary">Binary done/not done</option><option value="quantity">Quantity based</option><option value="time">Time based</option></select></div>
          <div className="space-y-2"><FieldLabel>Target</FieldLabel><input className="glass-field" type="number" min="1" value={draft.target} onChange={(event) => updateDraft("target", Number(event.target.value))} /></div>
          <div className="space-y-2"><FieldLabel>Unit</FieldLabel><input className="glass-field" value={draft.unit} onChange={(event) => updateDraft("unit", event.target.value)} /></div>
          <div className="space-y-2"><FieldLabel>Reminder</FieldLabel><input className="glass-field" type="time" value={draft.reminderTime} onChange={(event) => updateDraft("reminderTime", event.target.value)} /></div>
        </div>
        <div className="mt-4 space-y-2"><FieldLabel>Custom days</FieldLabel><div className="grid grid-cols-7 gap-2">{DAYS.map((label, index) => <button key={label} type="button" className={cx("day-button", days.includes(index) && "day-button-active")} onClick={() => setDays((current) => (current.includes(index) ? current.filter((day) => day !== index) : [...current, index].sort()))}>{label.slice(0, 1)}</button>)}</div></div>
        <button className="primary-button mt-5 w-full" type="submit">Save habit</button>
      </form>
    </div>
  );
}

function HabitsPage({ user, onAddTemplate, onUpdateHabit, onDeleteHabit, onLog }: { user: UserAccount; onAddTemplate: (template: HabitTemplate) => void; onUpdateHabit: (habitId: string, patch: Partial<Habit>) => void; onDeleteHabit: (habitId: string) => void; onLog: (habitId: string, action: "complete" | "increment" | "skip", amount?: number, note?: string) => void }) {
  return (
    <>
      <SectionHeader eyebrow="Core features" title="Habit studio" body="Create habits, edit schedules, pause, skip, stack routines, and log from the same mobile-first surface." />
      <div className="grid grid-cols-2 gap-3">{HABIT_TEMPLATES.map((template) => <button key={template.name} className="glass-surface pressable p-4 text-left" onClick={() => onAddTemplate(template)}><span className={cx("habit-icon mb-3", `tone-${template.color}`)}>{template.icon}</span><span className="block text-sm font-semibold text-white">{template.name}</span><span className="mt-1 block text-xs text-white/45">Quick add template</span></button>)}</div>
      <div className="space-y-3">{user.habits.map((habit) => <GlassPanel key={habit.id} className="p-4"><HabitTile user={user} habit={habit} onLog={onLog} onUpdateHabit={onUpdateHabit} compact /><div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2"><div className="space-y-2"><FieldLabel>Schedule</FieldLabel><select className="glass-field" value={habit.schedule} onChange={(event) => onUpdateHabit(habit.id, { schedule: event.target.value as ScheduleMode })}><option value="daily">Daily</option><option value="weekly">X times per week</option><option value="custom">Custom days</option><option value="alternate">Alternate days</option></select></div><div className="space-y-2"><FieldLabel>Vacation until</FieldLabel><input className="glass-field" type="date" value={habit.vacationUntil} onChange={(event) => onUpdateHabit(habit.id, { vacationUntil: event.target.value })} /></div><div className="space-y-2"><FieldLabel>Stack after</FieldLabel><select className="glass-field" value={habit.stackAfter} onChange={(event) => onUpdateHabit(habit.id, { stackAfter: event.target.value })}><option value="">No stack</option>{user.habits.filter((item) => item.id !== habit.id).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div><div className="space-y-2"><FieldLabel>Location reminder hint</FieldLabel><input className="glass-field" value={habit.locationHint} onChange={(event) => onUpdateHabit(habit.id, { locationHint: event.target.value })} placeholder="Gym, library, home" /></div></div><div className="mt-3 flex flex-wrap gap-2"><button className="small-glass-button" onClick={() => onDeleteHabit(habit.id)}>Delete</button><span className="text-xs text-white/40">Grace {habit.graceDays} - Freeze {habit.freezeTokens} - Difficulty {habit.difficulty}</span></div></GlassPanel>)}</div>
    </>
  );
}

function Heatmap({ stats }: { stats: Stats }) {
  return <div className="grid grid-cols-7 gap-2">{stats.heatmap.map((day) => <div key={day.date} className="heat-cell" title={`${day.date}: ${Math.round(day.score * 100)}%`} style={{ opacity: 0.25 + day.score * 0.75, transform: `scale(${0.92 + day.score * 0.08})` }} />)}</div>;
}

function InsightsPage({ user, stats }: { user: UserAccount; stats: Stats }) {
  const topHabit = [...user.habits].sort((a, b) => habitStreak(user, b) - habitStreak(user, a))[0];
  const moodText = user.journal.length ? `Your notes most often mention mood as ${user.journal.at(-1)?.mood ?? user.profile.currentMood}; compare it with ${stats.completion}% completion.` : "Add journal notes to reveal habit vs mood correlation.";
  return (
    <>
      <SectionHeader eyebrow="Progress and analytics" title="Signals without clutter" body="Streaks, heatmaps, rolling averages, failure patterns, and consistency scoring update from your local logs." />
      <GlassPanel className="p-4"><div className="grid grid-cols-2 gap-3"><Metric label="Completion" value={`${stats.completion}%`} hint="30 day" /><Metric label="Consistency" value={`${stats.consistency}%`} hint="0.8+ days" /><Metric label="Best streak" value={`${stats.bestStreak}`} hint="lifetime window" /><Metric label="Lifetime" value={`${stats.lifetime}`} hint="completed logs" /></div></GlassPanel>
      <GlassPanel className="p-4"><div className="mb-4 flex items-center justify-between"><h3 className="font-semibold">Calendar heatmap</h3><span className="text-xs text-white/45">42 days</span></div><Heatmap stats={stats} /></GlassPanel>
      <GlassPanel className="p-4"><h3 className="font-semibold">Weekly trend</h3><div className="mt-4 flex h-32 items-end gap-2">{stats.weekTrend.map((value, index) => <div key={`${value}-${index}`} className="flex flex-1 flex-col items-center gap-2"><div className="w-full rounded-t-full bg-gradient-to-t from-cyan-400 to-violet-400 shadow-[0_0_24px_rgba(34,211,238,0.25)]" style={{ height: `${Math.max(value, 4)}%` }} /><span className="text-[10px] text-white/40">{DAYS[new Date(`${addDays(dateKey(), index - 6)}T12:00:00`).getDay()]}</span></div>)}</div></GlassPanel>
      <GlassPanel className="p-4"><h3 className="font-semibold">Monthly trend</h3><div className="mt-4 space-y-3">{stats.monthTrend.map((value, index) => <div key={`${value}-${index}`} className="space-y-1"><div className="flex justify-between text-xs text-white/45"><span>Week {index + 1}</span><span>{value}%</span></div><div className="h-2 rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-blue-400 to-fuchsia-400" style={{ width: `${value}%` }} /></div></div>)}</div></GlassPanel>
      <GlassPanel className="p-4"><h3 className="font-semibold">Smart insights</h3><div className="mt-3 space-y-3 text-sm leading-6 text-white/60"><p>Best day: {stats.bestDay}. Worst day: {stats.worstDay}. Rolling average: {stats.rollingAverage}%.</p><p>Failure pattern detection: {stats.failurePattern} needs the gentlest recovery plan right now.</p><p>Best performing habit: {topHabit ? `${topHabit.name} with streak ${habitStreak(user, topHabit)}` : "Create a habit to begin."}</p><p>{moodText}</p></div></GlassPanel>
    </>
  );
}

function RemindersPage({ user, onUpdateHabit }: { user: UserAccount; onUpdateHabit: (habitId: string, patch: Partial<Habit>) => void }) {
  const [selectedHabitId, setSelectedHabitId] = useState(user.habits[0]?.id ?? "");
  const [time, setTime] = useState("09:00");
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [message, setMessage] = useState("");
  const selectedHabit = user.habits.find((habit) => habit.id === selectedHabitId);
  const now = new Date();
  const dueNow = user.habits.flatMap((habit) => habit.reminders.filter((reminder) => reminder.enabled && reminder.days.includes(now.getDay())).map((reminder) => ({ habit, reminder })));
  const addReminder = (smart: boolean) => {
    if (!selectedHabit) return;
    const reminder: Reminder = { id: uid("reminder"), time: smart ? smartReminderTime(user) : time, days, smart, enabled: true };
    onUpdateHabit(selectedHabit.id, { reminders: [...selectedHabit.reminders, reminder] });
    setMessage(smart ? "Adaptive reminder added from your wake and sleep rhythm." : "Reminder added.");
  };
  const updateReminder = (habit: Habit, reminder: Reminder, patch: Partial<Reminder>) => onUpdateHabit(habit.id, { reminders: habit.reminders.map((item) => (item.id === reminder.id ? { ...item, ...patch } : item)) });
  const deleteReminder = (habit: Habit, reminder: Reminder) => onUpdateHabit(habit.id, { reminders: habit.reminders.filter((item) => item.id !== reminder.id) });
  const requestNotifications = async () => {
    if (!("Notification" in window)) {
      setMessage("This browser does not support system notifications.");
      return;
    }
    const permission = await Notification.requestPermission();
    setMessage(permission === "granted" ? "Notifications enabled for this device." : "Notifications were not enabled.");
  };
  const testNotification = (habit: Habit) => {
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(`Reminder: ${habit.name}`, { body: "Log it now or snooze without pressure." });
      setMessage("Test notification sent.");
    } else setMessage("Enable notifications first, or use in-app reminders.");
  };
  return (
    <>
      <SectionHeader eyebrow="Reminder system" title="Adaptive nudges" body="Multiple reminders, snooze, reschedule, smart timing, and anti-spam limits stay under your control." />
      <GlassPanel className="p-4"><div className="grid gap-3 sm:grid-cols-2"><div className="space-y-2"><FieldLabel>Habit</FieldLabel><select className="glass-field" value={selectedHabitId} onChange={(event) => setSelectedHabitId(event.target.value)}>{user.habits.map((habit) => <option key={habit.id} value={habit.id}>{habit.name}</option>)}</select></div><div className="space-y-2"><FieldLabel>Time</FieldLabel><input className="glass-field" type="time" value={time} onChange={(event) => setTime(event.target.value)} /></div></div><div className="mt-4 grid grid-cols-7 gap-2">{DAYS.map((label, index) => <button key={label} className={cx("day-button", days.includes(index) && "day-button-active")} onClick={() => setDays((current) => (current.includes(index) ? current.filter((day) => day !== index) : [...current, index].sort()))}>{label.slice(0, 1)}</button>)}</div><div className="mt-4 flex flex-wrap gap-2"><button className="primary-button" onClick={() => addReminder(false)}>Add reminder</button><button className="glass-button" onClick={() => addReminder(true)}>Smart reminder</button><button className="glass-button" onClick={requestNotifications}>Enable notifications</button></div><p className="mt-3 text-xs text-white/45">Anti-spam system: max {user.profile.notificationLimit} active reminders per habit per day.</p></GlassPanel>
      <div className="space-y-3">{user.habits.map((habit) => <GlassPanel key={habit.id} className="p-4"><div className="flex items-center justify-between gap-3"><div><h3 className="font-semibold">{habit.name}</h3><p className="text-xs text-white/45">{habit.reminders.length} reminders</p></div><button className="small-glass-button" onClick={() => testNotification(habit)}>Test</button></div><div className="mt-3 space-y-2">{habit.reminders.map((reminder) => <div key={reminder.id} className="rounded-2xl border border-white/10 bg-white/[0.05] p-3"><div className="flex items-center justify-between gap-3"><div><p className="font-medium">{reminder.time} {reminder.smart ? "smart" : "custom"}</p><p className="text-xs text-white/45">{reminder.days.map((day) => DAYS[day]).join(", ")}{reminder.snoozedUntil ? ` - snoozed until ${new Date(reminder.snoozedUntil).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : ""}</p></div><button className="small-glass-button" onClick={() => updateReminder(habit, reminder, { enabled: !reminder.enabled })}>{reminder.enabled ? "On" : "Off"}</button></div><div className="mt-3 flex flex-wrap gap-2"><button className="small-glass-button" onClick={() => updateReminder(habit, reminder, { snoozedUntil: new Date(Date.now() + 15 * 60_000).toISOString() })}>Snooze 15m</button><button className="small-glass-button" onClick={() => updateReminder(habit, reminder, { time })}>Reschedule</button><button className="small-glass-button" onClick={() => deleteReminder(habit, reminder)}>Delete</button></div></div>)}</div></GlassPanel>)}</div>
      <GlassPanel className="p-4"><h3 className="font-semibold">Due now</h3><p className="mt-2 text-sm text-white/55">{dueNow.length ? dueNow.slice(0, user.profile.notificationLimit).map((item) => `${item.habit.name} at ${item.reminder.time}`).join(", ") : "No in-app reminders due in this moment."}</p></GlassPanel>
      {message ? <p className="rounded-2xl bg-cyan-400/10 p-3 text-sm text-cyan-50/80">{message}</p> : null}
    </>
  );
}

function smartReminderTime(user: UserAccount) {
  const wakeHour = Number(user.profile.wakeTime.split(":")[0]) || 7;
  const suggested = clamp(wakeHour + 2, 6, 21);
  return `${String(suggested).padStart(2, "0")}:00`;
}

function CoachPage({ user, stats, onAddTemplate, onUpdateHabit, onLog }: { user: UserAccount; stats: Stats; onAddTemplate: (template: HabitTemplate) => void; onUpdateHabit: (habitId: string, patch: Partial<Habit>) => void; onLog: (habitId: string, action: "complete" | "increment" | "skip", amount?: number, note?: string) => void }) {
  const [command, setCommand] = useState("");
  const [response, setResponse] = useState("Try: done water, study 30, skip sleep, or mobility 10.");
  const suggested = HABIT_TEMPLATES.filter((template) => {
    const text = `${user.profile.focusGoal} ${user.profile.blocker}`.toLowerCase();
    return text.includes(template.category.toLowerCase()) || text.includes(template.name.split(" ")[0].toLowerCase());
  }).slice(0, 3);
  const suggestions = suggested.length ? suggested : HABIT_TEMPLATES.slice(0, 3);
  const runCommand = () => {
    const lower = command.toLowerCase();
    const habit = user.habits.find((item) => lower.includes(item.name.toLowerCase().split(" ")[0]) || lower.includes(item.category.toLowerCase()));
    if (!habit) {
      setResponse("No matching habit found. Add it first or mention a habit name.");
      return;
    }
    const amount = Number(lower.match(/\d+/)?.[0] ?? (habit.targetType === "time" ? 5 : 1));
    if (lower.includes("skip")) onLog(habit.id, "skip", 0, "Conversational skip");
    else if (lower.includes("done") || lower.includes("complete")) onLog(habit.id, "complete", amount, "Conversational log");
    else onLog(habit.id, "increment", amount, "Conversational log");
    setResponse(`${habit.name} updated from conversational logging.`);
    setCommand("");
  };
  const startVoice = () => {
    const speechWindow = window as unknown as { SpeechRecognition?: SpeechRecognitionConstructor; webkitSpeechRecognition?: SpeechRecognitionConstructor };
    const SpeechRecognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setResponse("Voice logging is not supported in this browser. Text logging still works.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "en-US";
    recognition.onresult = (event) => setCommand(event.results[0][0].transcript);
    recognition.onerror = () => setResponse("Voice capture could not start. Check microphone permission.");
    recognition.start();
  };
  return (
    <>
      <SectionHeader eyebrow="Personalization and psychology" title="On-device coach" body="AI-style suggestions, recovery plans, adaptive difficulty, grace days, and conversational logging run from your saved data." />
      <GlassPanel className="p-4"><h3 className="font-semibold">Suggested habits</h3><p className="mt-1 text-sm text-white/50">Based on your goal: {user.profile.focusGoal}</p><div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">{suggestions.map((template) => <button key={template.name} className="glass-button text-left" onClick={() => onAddTemplate(template)}><span className="block font-semibold">{template.name}</span><span className="text-xs text-white/45">{template.category}</span></button>)}</div></GlassPanel>
      <GlassPanel className="p-4"><h3 className="font-semibold">Failure analysis</h3><p className="mt-2 text-sm leading-6 text-white/60">The current pattern points to {stats.failurePattern}. The recovery plan is to lower friction, use one grace day, and restart with the smallest target for two sessions.</p><div className="mt-4 space-y-3">{user.habits.map((habit) => <div key={habit.id} className="rounded-2xl border border-white/10 bg-white/[0.05] p-3"><div className="flex items-center justify-between gap-3"><div><p className="font-medium">{habit.name}</p><p className="text-xs text-white/45">Target {habit.target} {habit.unit} - difficulty {habit.difficulty}</p></div><select className="glass-field max-w-32" value={habit.motivationMode} onChange={(event) => onUpdateHabit(habit.id, { motivationMode: event.target.value as MotivationMode })}><option value="solo">Solo</option><option value="social">Social</option><option value="gamified">Gamified</option></select></div><div className="mt-3 flex flex-wrap gap-2"><button className="small-glass-button" onClick={() => onUpdateHabit(habit.id, { target: Math.max(1, Math.round(habit.target * 0.8)), difficulty: Math.max(1, habit.difficulty - 1) })}>Make easier</button><button className="small-glass-button" onClick={() => onUpdateHabit(habit.id, { target: Math.round(habit.target * 1.2) + 1, difficulty: Math.min(5, habit.difficulty + 1) })}>Raise difficulty</button><button className="small-glass-button" onClick={() => onUpdateHabit(habit.id, { graceDays: habit.graceDays + 1 })}>Recovery grace</button></div></div>)}</div></GlassPanel>
      <GlassPanel className="p-4"><h3 className="font-semibold">Conversational logging</h3><p className="mt-1 text-sm text-white/50">Text or voice turns into fast input without extra steps.</p><div className="mt-4 flex gap-2"><input className="glass-field" value={command} onChange={(event) => setCommand(event.target.value)} placeholder="done water, study 30..." /><button className="glass-button" onClick={startVoice}>Voice</button></div><button className="primary-button mt-3 w-full" onClick={runCommand}>Log command</button><p className="mt-3 text-sm text-white/55">{response}</p></GlassPanel>
      <GlassPanel className="p-4"><h3 className="font-semibold">Positive reinforcement</h3><p className="mt-2 text-sm leading-6 text-white/60">Your streaks use grace days and freeze tokens, so missing a difficult day does not erase momentum. Restart plans stay gentle by default.</p></GlassPanel>
    </>
  );
}

function JournalPage({ user, onAddJournal, onDeleteJournal }: { user: UserAccount; onAddJournal: (entry: JournalEntry) => void; onDeleteJournal: (entryId: string) => void }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [mood, setMood] = useState(user.profile.currentMood);
  const [tags, setTags] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onAddJournal({ id: uid("journal"), date: dateKey(), title: title || "Daily note", body, mood, tags });
    setTitle("");
    setBody("");
    setTags("");
  };
  return (
    <>
      <SectionHeader eyebrow="Notes and mood" title="Private journal" body="Write reflections, tag patterns, and keep mood context saved in local mobile storage." />
      <GlassPanel className="p-4"><form className="space-y-3" onSubmit={submit}><input className="glass-field" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Title" /><textarea className="glass-field min-h-32" value={body} onChange={(event) => setBody(event.target.value)} required placeholder="What happened today?" /><div className="grid grid-cols-2 gap-3"><select className="glass-field" value={mood} onChange={(event) => setMood(event.target.value)}><option>steady</option><option>energized</option><option>stressed</option><option>low</option><option>focused</option></select><input className="glass-field" value={tags} onChange={(event) => setTags(event.target.value)} placeholder="tags" /></div><button className="primary-button w-full" type="submit">Save note</button></form></GlassPanel>
      <div className="space-y-3">{user.journal.map((entry) => <GlassPanel key={entry.id} className="p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-xs text-cyan-100/50">{formatDateLabel(entry.date)} - {entry.mood}</p><h3 className="mt-1 font-semibold">{entry.title}</h3></div><button className="small-glass-button" onClick={() => onDeleteJournal(entry.id)}>Delete</button></div><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-white/65">{entry.body}</p>{entry.tags ? <p className="mt-3 text-xs text-white/40">Tags: {entry.tags}</p> : null}</GlassPanel>)}</div>
    </>
  );
}

function SocialPage({ store, user, onAddFriend, onCreateChallenge }: { store: Store; user: UserAccount; onAddFriend: (username: string) => string; onCreateChallenge: (challenge: Challenge) => void }) {
  const [username, setUsername] = useState("");
  const [message, setMessage] = useState("");
  const [friendId, setFriendId] = useState(user.friends[0] ?? "");
  const [habitId, setHabitId] = useState(user.habits[0]?.id ?? "");
  const [title, setTitle] = useState("7 day consistency challenge");
  const friends = store.users.filter((account) => user.friends.includes(account.id));
  const leaderboard = [...store.users].map((account) => ({ account, score: account.xp + calculateStats(account).lifetime * 10 })).sort((a, b) => b.score - a.score);
  const addFriend = () => {
    setMessage(onAddFriend(username));
    setUsername("");
  };
  const createChallenge = () => {
    if (!friendId || !habitId) {
      setMessage("Choose a friend and a habit first.");
      return;
    }
    onCreateChallenge({ id: uid("challenge"), title, ownerId: user.id, participantIds: [user.id, friendId], habitId, goal: "Highest completion score wins.", createdAt: new Date().toISOString(), endsAt: addDays(dateKey(), 7) });
    setMessage("Shared challenge created.");
  };
  return (
    <>
      <SectionHeader eyebrow="Social and accountability" title="Connect locally" body="Add local accounts on this device as friends, share habit challenges, and compare optional leaderboards." />
      <GlassPanel className="p-4"><h3 className="font-semibold">Add friend or partner</h3><div className="mt-3 flex gap-2"><input className="glass-field" value={username} onChange={(event) => setUsername(event.target.value)} placeholder="username" /><button className="primary-button" onClick={addFriend}>Add</button></div><p className="mt-3 text-xs text-white/45">Discoverable users: {store.users.filter((account) => account.id !== user.id && account.profile.socialDiscovery).map((account) => account.username).join(", ") || "none"}</p>{message ? <p className="mt-3 text-sm text-cyan-50/75">{message}</p> : null}</GlassPanel>
      <GlassPanel className="p-4"><h3 className="font-semibold">Shared habit tracking</h3><div className="mt-3 grid gap-3 sm:grid-cols-2"><select className="glass-field" value={friendId} onChange={(event) => setFriendId(event.target.value)}><option value="">Choose friend</option>{friends.map((friend) => <option key={friend.id} value={friend.id}>{friend.profile.name}</option>)}</select><select className="glass-field" value={habitId} onChange={(event) => setHabitId(event.target.value)}><option value="">Choose habit</option>{user.habits.map((habit) => <option key={habit.id} value={habit.id}>{habit.name}</option>)}</select><input className="glass-field sm:col-span-2" value={title} onChange={(event) => setTitle(event.target.value)} /></div><button className="primary-button mt-3 w-full" onClick={createChallenge}>Create group challenge</button></GlassPanel>
      <GlassPanel className="p-4"><h3 className="font-semibold">Group challenges</h3><div className="mt-3 space-y-2">{store.challenges.filter((challenge) => challenge.participantIds.includes(user.id)).map((challenge) => <div key={challenge.id} className="rounded-2xl border border-white/10 bg-white/[0.05] p-3"><p className="font-medium">{challenge.title}</p><p className="text-xs text-white/45">Ends {formatDateLabel(challenge.endsAt)} - {challenge.goal}</p></div>)}{!store.challenges.some((challenge) => challenge.participantIds.includes(user.id)) ? <p className="text-sm text-white/50">No group challenges yet.</p> : null}</div></GlassPanel>
      <GlassPanel className="p-4"><h3 className="font-semibold">Optional leaderboard</h3><div className="mt-3 space-y-2">{leaderboard.map((item, index) => <div key={item.account.id} className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.05] px-3 py-2"><span>{index + 1}. {item.account.profile.name}</span><span className="text-cyan-100/70">{item.score} pts</span></div>)}</div></GlassPanel>
    </>
  );
}

function RewardsPage({ user, stats, onUpdateProfile }: { user: UserAccount; stats: Stats; onUpdateProfile: (patch: Partial<Profile>) => void }) {
  const earned = earnedAchievements(user, stats);
  const progressToNext = user.xp % 120;
  return (
    <>
      <SectionHeader eyebrow="Gamification" title="Optional progression" body="XP, levels, rewards, achievements, and avatar growth can be turned on or off at any time." />
      <GlassPanel className="p-4"><div className="flex items-center justify-between gap-3"><div><h3 className="font-semibold">Gamified mode</h3><p className="text-sm text-white/50">Current level {user.level} - {user.xp} XP</p></div><button className="glass-button" onClick={() => onUpdateProfile({ gamificationEnabled: !user.profile.gamificationEnabled })}>{user.profile.gamificationEnabled ? "On" : "Off"}</button></div><div className="mt-4 h-3 rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-violet-400" style={{ width: `${(progressToNext / 120) * 100}%` }} /></div></GlassPanel>
      <GlassPanel className="p-5 text-center"><div className="avatar-orb mx-auto" style={{ width: `${110 + user.level * 8}px`, height: `${110 + user.level * 8}px` }} /><h3 className="mt-4 font-semibold">Avatar growth</h3><p className="mt-1 text-sm text-white/50">Your character brightens as consistent habits build XP.</p></GlassPanel>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{ACHIEVEMENTS.map((achievement) => { const unlocked = earned.some((item) => item.id === achievement.id); return <GlassPanel key={achievement.id} className={cx("p-4", unlocked ? "opacity-100" : "opacity-55")}><p className="text-xs uppercase tracking-[0.2em] text-white/40">{unlocked ? "Unlocked" : "Locked"}</p><h3 className="mt-2 font-semibold">{achievement.title}</h3><p className="mt-1 text-sm text-white/50">{achievement.detail}</p></GlassPanel>; })}</div>
      <GlassPanel className="p-4"><h3 className="font-semibold">Rewards and unlockables</h3><p className="mt-2 text-sm text-white/55">Level 2 unlocks violet glow. Level 3 unlocks refraction trail. Level 5 unlocks deeper iridescent reflections.</p></GlassPanel>
    </>
  );
}

function PlannerPage({ user, onAddTask, onToggleTask, onDeleteTask }: { user: UserAccount; onAddTask: (task: Task) => void; onToggleTask: (taskId: string) => void; onDeleteTask: (taskId: string) => void }) {
  const [title, setTitle] = useState("");
  const [habitId, setHabitId] = useState("");
  const [focusMinutes, setFocusMinutes] = useState(25);
  const todayTasks = user.tasks.filter((task) => task.date === dateKey());
  const deepWork = user.tasks.filter((task) => task.done).reduce((sum, task) => sum + task.focusMinutes, 0);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onAddTask({ id: uid("task"), title, date: dateKey(), done: false, habitId, focusMinutes, createdAt: new Date().toISOString() });
    setTitle("");
    setHabitId("");
    setFocusMinutes(25);
  };
  return (
    <>
      <SectionHeader eyebrow="Productivity integration" title="Daily planner" body="Link tasks with habits, track deep work, and keep planning lightweight." />
      <GlassPanel className="p-4"><form className="space-y-3" onSubmit={submit}><input className="glass-field" value={title} onChange={(event) => setTitle(event.target.value)} required placeholder="Task title" /><div className="grid grid-cols-2 gap-3"><select className="glass-field" value={habitId} onChange={(event) => setHabitId(event.target.value)}><option value="">Link habit</option>{user.habits.map((habit) => <option key={habit.id} value={habit.id}>{habit.name}</option>)}</select><input className="glass-field" type="number" min="0" value={focusMinutes} onChange={(event) => setFocusMinutes(Number(event.target.value))} /></div><button className="primary-button w-full" type="submit">Add task</button></form></GlassPanel>
      <GlassPanel className="p-4"><h3 className="font-semibold">Deep work total</h3><p className="mt-2 text-3xl font-semibold">{deepWork} min</p></GlassPanel>
      <div className="space-y-3">{todayTasks.map((task) => <GlassPanel key={task.id} className="p-4"><div className="flex items-center justify-between gap-3"><button className="text-left" onClick={() => onToggleTask(task.id)}><p className={cx("font-semibold", task.done && "line-through text-white/45")}>{task.title}</p><p className="text-xs text-white/45">{task.focusMinutes} min - {user.habits.find((habit) => habit.id === task.habitId)?.name ?? "no habit link"}</p></button><button className="small-glass-button" onClick={() => onDeleteTask(task.id)}>Delete</button></div></GlassPanel>)}</div>
    </>
  );
}

function ToolsPage({ onAddDeepWork }: { onAddDeepWork: (minutes: number) => void }) {
  const [stopwatch, setStopwatch] = useState(0);
  const [stopwatchRunning, setStopwatchRunning] = useState(false);
  const [timer, setTimer] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);
  const [pomodoro, setPomodoro] = useState(25 * 60);
  const [pomodoroRunning, setPomodoroRunning] = useState(false);
  useEffect(() => { if (!stopwatchRunning) return undefined; const id = window.setInterval(() => setStopwatch((value) => value + 1), 1000); return () => window.clearInterval(id); }, [stopwatchRunning]);
  useEffect(() => { if (!timerRunning) return undefined; const id = window.setInterval(() => setTimer((value) => Math.max(0, value - 1)), 1000); return () => window.clearInterval(id); }, [timerRunning]);
  useEffect(() => { if (!pomodoroRunning) return undefined; const id = window.setInterval(() => setPomodoro((value) => Math.max(0, value - 1)), 1000); return () => window.clearInterval(id); }, [pomodoroRunning]);
  useEffect(() => { if (pomodoro === 0 && pomodoroRunning) { setPomodoroRunning(false); onAddDeepWork(25); } }, [onAddDeepWork, pomodoro, pomodoroRunning]);
  return (
    <>
      <SectionHeader eyebrow="Stopwatch and timer" title="Focus tools" body="Stopwatch, timer, Pomodoro, and deep work tracking live in a separate utility page." />
      <GlassPanel className="p-4 text-center"><p className="text-xs uppercase tracking-[0.25em] text-white/40">Stopwatch</p><p className="mt-3 text-5xl font-semibold tabular-nums">{formatSeconds(stopwatch)}</p><div className="mt-4 flex justify-center gap-2"><button className="primary-button" onClick={() => setStopwatchRunning((value) => !value)}>{stopwatchRunning ? "Pause" : "Start"}</button><button className="glass-button" onClick={() => setStopwatch(0)}>Reset</button></div></GlassPanel>
      <GlassPanel className="p-4 text-center"><p className="text-xs uppercase tracking-[0.25em] text-white/40">Timer</p><p className="mt-3 text-5xl font-semibold tabular-nums">{formatSeconds(timer)}</p><div className="mt-4 grid grid-cols-3 gap-2">{[300, 600, 1800].map((seconds) => <button key={seconds} className="glass-button" onClick={() => setTimer(seconds)}>{seconds / 60}m</button>)}</div><div className="mt-3 flex justify-center gap-2"><button className="primary-button" onClick={() => setTimerRunning((value) => !value)}>{timerRunning ? "Pause" : "Start"}</button><button className="glass-button" onClick={() => setTimer(300)}>Reset</button></div></GlassPanel>
      <GlassPanel className="p-4 text-center"><p className="text-xs uppercase tracking-[0.25em] text-white/40">Pomodoro</p><p className="mt-3 text-5xl font-semibold tabular-nums">{formatSeconds(pomodoro)}</p><div className="mt-4 flex justify-center gap-2"><button className="primary-button" onClick={() => setPomodoroRunning((value) => !value)}>{pomodoroRunning ? "Pause" : "Start"}</button><button className="glass-button" onClick={() => setPomodoro(25 * 60)}>Reset</button><button className="glass-button" onClick={() => onAddDeepWork(25)}>Save 25m</button></div></GlassPanel>
    </>
  );
}

function formatSeconds(total: number) {
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function PrivacyPage({ user, store, onExportBackup, onExportCsv, onImportBackup }: { user: UserAccount; store: Store; onExportBackup: () => void; onExportCsv: () => void; onImportBackup: (file: File) => void }) {
  return (
    <>
      <SectionHeader eyebrow="Data and privacy" title="Local-first control" body="Export, restore, and keep tracking optional. Your account data is saved in this browser's mobile storage." />
      <GlassPanel className="p-4"><div className="grid gap-3 sm:grid-cols-2"><Metric label="Habits" value={`${user.habits.length}`} hint="local" /><Metric label="Logs" value={`${user.logs.length}`} hint="local" /><Metric label="Notes" value={`${user.journal.length}`} hint="private" /><Metric label="Accounts" value={`${store.users.length}`} hint="device" /></div></GlassPanel>
      <GlassPanel className="p-4"><h3 className="font-semibold">Export and backup</h3><p className="mt-2 text-sm leading-6 text-white/55">Use CSV for habit logs and JSON backup for local restore or manual cross-platform sync.</p><div className="mt-4 flex flex-wrap gap-2"><button className="primary-button" onClick={onExportBackup}>Export backup</button><button className="glass-button" onClick={onExportCsv}>Export CSV</button><label className="glass-button cursor-pointer">Import backup<input className="hidden" type="file" accept="application/json" onChange={(event: ChangeEvent<HTMLInputElement>) => event.target.files?.[0] && onImportBackup(event.target.files[0])} /></label></div></GlassPanel>
      <GlassPanel className="p-4"><h3 className="font-semibold">Privacy-first system</h3><p className="mt-2 text-sm leading-6 text-white/55">No forced tracking, no remote server requirement, and no social sharing unless you add friends or create challenges.</p></GlassPanel>
    </>
  );
}

function ProfilePage({ user, online, onUpdateProfile, onLogout, onDeleteAccount }: { user: UserAccount; online: boolean; onUpdateProfile: (patch: Partial<Profile>) => void; onLogout: () => void; onDeleteAccount: () => void }) {
  return (
    <>
      <SectionHeader eyebrow="UX and account" title="Personal settings" body="Edit your personal details, dark interface preferences, vacation mode, widgets, and account session." />
      <GlassPanel className="p-4"><div className="grid gap-3 sm:grid-cols-2"><div className="space-y-2"><FieldLabel>Name</FieldLabel><input className="glass-field" value={user.profile.name} onChange={(event) => onUpdateProfile({ name: event.target.value })} /></div><div className="space-y-2"><FieldLabel>Age</FieldLabel><input className="glass-field" type="number" value={user.profile.age} onChange={(event) => onUpdateProfile({ age: Number(event.target.value) })} /></div><div className="space-y-2"><FieldLabel>Pronouns</FieldLabel><input className="glass-field" value={user.profile.pronouns} onChange={(event) => onUpdateProfile({ pronouns: event.target.value })} /></div><div className="space-y-2"><FieldLabel>Primary goal</FieldLabel><input className="glass-field" value={user.profile.focusGoal} onChange={(event) => onUpdateProfile({ focusGoal: event.target.value })} /></div><div className="space-y-2"><FieldLabel>Wake time</FieldLabel><input className="glass-field" type="time" value={user.profile.wakeTime} onChange={(event) => onUpdateProfile({ wakeTime: event.target.value })} /></div><div className="space-y-2"><FieldLabel>Sleep time</FieldLabel><input className="glass-field" type="time" value={user.profile.sleepTime} onChange={(event) => onUpdateProfile({ sleepTime: event.target.value })} /></div><div className="space-y-2"><FieldLabel>Vacation mode until</FieldLabel><input className="glass-field" type="date" value={user.profile.vacationUntil} onChange={(event) => onUpdateProfile({ vacationUntil: event.target.value })} /></div><div className="space-y-2"><FieldLabel>Anti-spam limit</FieldLabel><input className="glass-field" type="number" min="1" max="6" value={user.profile.notificationLimit} onChange={(event) => onUpdateProfile({ notificationLimit: Number(event.target.value) })} /></div><div className="space-y-2"><FieldLabel>Privacy mode</FieldLabel><select className="glass-field" value={user.profile.privacyMode} onChange={(event) => onUpdateProfile({ privacyMode: event.target.value as PrivacyMode })}><option value="private">Private</option><option value="friends">Friends</option><option value="discoverable">Discoverable</option></select></div><div className="space-y-2"><FieldLabel>Discovery</FieldLabel><button className="glass-button w-full" onClick={() => onUpdateProfile({ socialDiscovery: !user.profile.socialDiscovery })}>{user.profile.socialDiscovery ? "Discoverable" : "Hidden"}</button></div></div></GlassPanel>
      <GlassPanel className="p-4"><h3 className="font-semibold">Home screen widget preview</h3><div className="mt-4 rounded-[1.5rem] border border-white/15 bg-white/[0.08] p-4"><p className="text-xs text-white/45">Today</p><p className="mt-1 text-2xl font-semibold">{user.habits.length} habits ready</p><p className="mt-1 text-sm text-white/50">Offline mode: {online ? "online now" : "working offline"}</p></div></GlassPanel>
      <GlassPanel className="p-4"><h3 className="font-semibold">Session</h3><p className="mt-2 text-sm text-white/55">Use the same username and password later on this device to login again.</p><div className="mt-4 flex flex-wrap gap-2"><button className="primary-button" onClick={onLogout}>Sign out</button><button className="glass-button" onClick={onLogout}>Log out</button><button className="glass-button" onClick={onDeleteAccount}>Delete account</button></div></GlassPanel>
    </>
  );
}

export default function App() {
  const [store, setStore] = useState<Store>(() => loadStore());
  const [page, setPage] = useState<PageId>("today");
  const [showSplash, setShowSplash] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);

  useEffect(() => { const id = window.setTimeout(() => setShowSplash(false), 1700); return () => window.clearTimeout(id); }, []);
  useEffect(() => saveStore(store), [store]);
  useEffect(() => { const syncOnline = () => setOnline(navigator.onLine); window.addEventListener("online", syncOnline); window.addEventListener("offline", syncOnline); return () => { window.removeEventListener("online", syncOnline); window.removeEventListener("offline", syncOnline); }; }, []);

  const user = store.users.find((account) => account.id === store.activeUserId) ?? null;
  const stats = useMemo(() => (user ? calculateStats(user) : null), [user]);
  const updateActiveUser = (recipe: (account: UserAccount) => UserAccount) => setStore((current) => {
    if (!current.activeUserId) return current;
    return { ...current, users: current.users.map((account) => (account.id === current.activeUserId ? recipe(account) : account)) };
  });
  const handleCreateAccount = (input: OnboardingInput) => {
    if (!input.name.trim() || !input.age || !input.username.trim() || input.password.length < 4) return "Name, age, username, and a 4+ character password are required.";
    const username = normalizeUsername(input.username);
    if (store.users.some((account) => account.username === username)) return "That username already exists on this device.";
    const account = createAccount(input);
    setStore((current) => ({ ...current, users: [...current.users, account], activeUserId: account.id }));
    return "Account created.";
  };
  const handleLogin = (usernameValue: string, passwordValue: string) => {
    const account = store.users.find((item) => item.username === normalizeUsername(usernameValue) && item.password === passwordValue);
    if (!account) return "No matching local account was found.";
    setStore((current) => ({ ...current, activeUserId: account.id }));
    return "Logged in.";
  };
  const logout = () => setStore((current) => ({ ...current, activeUserId: null }));
  const addTemplate = (template: HabitTemplate) => updateActiveUser((account) => ({ ...account, habits: [habitFromTemplate(template), ...account.habits] }));
  const addHabit = (habit: Habit) => updateActiveUser((account) => ({ ...account, habits: [habit, ...account.habits] }));
  const updateHabit = (habitId: string, patch: Partial<Habit>) => updateActiveUser((account) => ({ ...account, habits: account.habits.map((habit) => (habit.id === habitId ? { ...habit, ...patch } : habit)) }));
  const deleteHabit = (habitId: string) => updateActiveUser((account) => ({ ...account, habits: account.habits.filter((habit) => habit.id !== habitId), logs: account.logs.filter((log) => log.habitId !== habitId), tasks: account.tasks.map((task) => (task.habitId === habitId ? { ...task, habitId: "" } : task)) }));
  const logHabit = (habitId: string, action: "complete" | "increment" | "skip", amount = 1, note = "") => updateActiveUser((account) => {
    const habit = account.habits.find((item) => item.id === habitId);
    if (!habit) return account;
    const today = dateKey();
    const existing = account.logs.find((log) => log.habitId === habitId && log.date === today);
    const previousComplete = isLogComplete(habit, existing);
    const nextValue = action === "complete" ? habit.target : action === "increment" ? (existing?.value ?? 0) + amount : existing?.value ?? 0;
    const nextLog: HabitLog = { id: existing?.id ?? uid("log"), habitId, date: today, value: nextValue, completed: action === "skip" ? false : nextValue >= habit.target, skipped: action === "skip", note, createdAt: existing?.createdAt ?? new Date().toISOString(), source: note ? "note" : "tap" };
    const logs = existing ? account.logs.map((log) => (log.id === existing.id ? nextLog : log)) : [nextLog, ...account.logs];
    const nowComplete = isLogComplete(habit, nextLog);
    const earnedXp = account.profile.gamificationEnabled && !previousComplete && nowComplete ? 12 : 0;
    const xp = account.xp + earnedXp;
    return { ...account, logs, xp, level: nextLevelFromXp(xp) };
  });
  const updateProfile = (patch: Partial<Profile>) => updateActiveUser((account) => ({ ...account, profile: { ...account.profile, ...patch } }));
  const addJournal = (entry: JournalEntry) => updateActiveUser((account) => ({ ...account, journal: [entry, ...account.journal], profile: { ...account.profile, currentMood: entry.mood } }));
  const deleteJournal = (entryId: string) => updateActiveUser((account) => ({ ...account, journal: account.journal.filter((entry) => entry.id !== entryId) }));
  const addTask = (task: Task) => updateActiveUser((account) => ({ ...account, tasks: [task, ...account.tasks] }));
  const toggleTask = (taskId: string) => updateActiveUser((account) => ({ ...account, tasks: account.tasks.map((task) => (task.id === taskId ? { ...task, done: !task.done } : task)) }));
  const deleteTask = (taskId: string) => updateActiveUser((account) => ({ ...account, tasks: account.tasks.filter((task) => task.id !== taskId) }));
  const addDeepWork = (minutes: number) => addTask({ id: uid("task"), title: "Deep work session", date: dateKey(), done: true, habitId: "", focusMinutes: minutes, createdAt: new Date().toISOString() });
  const addFriend = (usernameValue: string) => {
    const username = normalizeUsername(usernameValue);
    if (!user) return "Login first.";
    const friend = store.users.find((account) => account.username === username);
    if (!friend) return "No local user with that username.";
    if (friend.id === user.id) return "You cannot add yourself.";
    setStore((current) => ({ ...current, users: current.users.map((account) => { if (account.id === user.id) return { ...account, friends: Array.from(new Set([...account.friends, friend.id])) }; if (account.id === friend.id) return { ...account, friends: Array.from(new Set([...account.friends, user.id])) }; return account; }) }));
    return "Friend connected.";
  };
  const createChallenge = (challenge: Challenge) => setStore((current) => ({ ...current, challenges: [challenge, ...current.challenges] }));
  const exportBackup = () => downloadFile(JSON.stringify(store, null, 2), `viraj-flow-backup-${dateKey()}.json`, "application/json");
  const exportCsv = () => {
    if (!user) return;
    const rows = ["date,habit,category,value,unit,completed,skipped,note"];
    user.logs.forEach((log) => {
      const habit = user.habits.find((item) => item.id === log.habitId);
      rows.push([log.date, habit?.name ?? "Deleted", habit?.category ?? "", String(log.value), habit?.unit ?? "", String(log.completed), String(log.skipped), log.note.replace(/,/g, " ")].join(","));
    });
    downloadFile(rows.join("\n"), `habit-logs-${dateKey()}.csv`, "text/csv");
  };
  const importBackup = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Store;
        if (Array.isArray(parsed.users) && Array.isArray(parsed.challenges)) setStore(parsed);
      } catch {
        window.alert("Backup could not be imported.");
      }
    };
    reader.readAsText(file);
  };
  const deleteAccount = () => {
    if (!user) return;
    const confirmed = window.confirm("Delete this local account and all saved data?");
    if (!confirmed) return;
    setStore((current) => ({ activeUserId: null, users: current.users.filter((account) => account.id !== user.id).map((account) => ({ ...account, friends: account.friends.filter((id) => id !== user.id) })), challenges: current.challenges.filter((challenge) => !challenge.participantIds.includes(user.id)) }));
  };
  if (showSplash) return <SplashScreen />;
  if (!user || !stats) return <AuthScreen store={store} onCreate={handleCreateAccount} onLogin={handleLogin} />;
  const pageView: Record<PageId, ReactNode> = {
    today: <TodayPage user={user} stats={stats} onLog={logHabit} onAddTemplate={addTemplate} onOpenCreate={() => setCreateOpen(true)} onUpdateProfile={updateProfile} />,
    habits: <HabitsPage user={user} onAddTemplate={addTemplate} onUpdateHabit={updateHabit} onDeleteHabit={deleteHabit} onLog={logHabit} />,
    insights: <InsightsPage user={user} stats={stats} />,
    reminders: <RemindersPage user={user} onUpdateHabit={updateHabit} />,
    coach: <CoachPage user={user} stats={stats} onAddTemplate={addTemplate} onUpdateHabit={updateHabit} onLog={logHabit} />,
    journal: <JournalPage user={user} onAddJournal={addJournal} onDeleteJournal={deleteJournal} />,
    social: <SocialPage store={store} user={user} onAddFriend={addFriend} onCreateChallenge={createChallenge} />,
    rewards: <RewardsPage user={user} stats={stats} onUpdateProfile={updateProfile} />,
    planner: <PlannerPage user={user} onAddTask={addTask} onToggleTask={toggleTask} onDeleteTask={deleteTask} />,
    tools: <ToolsPage onAddDeepWork={addDeepWork} />,
    privacy: <PrivacyPage user={user} store={store} onExportBackup={exportBackup} onExportCsv={exportCsv} onImportBackup={importBackup} />,
    profile: <ProfilePage user={user} online={online} onUpdateProfile={updateProfile} onLogout={logout} onDeleteAccount={deleteAccount} />,
  };
  return <><AppShell user={user} page={page} online={online} onPage={setPage} onLogout={logout} onOpenCreate={() => setCreateOpen(true)}>{pageView[page]}</AppShell><CreateHabitSheet open={createOpen} onClose={() => setCreateOpen(false)} onCreate={addHabit} /></>;
}