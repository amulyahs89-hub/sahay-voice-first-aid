import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, MicOff, Square, Phone, MessageSquare, Settings, MapPin, Wind, ChevronRight, X } from "lucide-react";
import {
  GUIDES,
  WAKE_WORDS,
  detectEmergency,
  hasAny,
  type Contact,
  type EmergencyType,
} from "@/lib/sahay-data";

type Mode = "home" | "asking" | "guiding" | "breathing";
type Status = "Idle" | "Listening" | "Speaking" | "Alerting";

/* eslint-disable @typescript-eslint/no-explicit-any */
const getSR = (): any =>
  typeof window === "undefined"
    ? null
    : (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null;

const BTN =
  "min-h-16 rounded-2xl px-5 text-xl font-bold flex items-center justify-center gap-3 transition active:scale-[0.97]";

export function Sahay() {
  const [mode, setMode] = useState<Mode>("home");
  const [status, setStatus] = useState<Status>("Idle");
  const [type, setType] = useState<EmergencyType | null>(null);
  const [step, setStep] = useState(0);
  const [heard, setHeard] = useState("");
  const [said, setSaid] = useState("");
  const [supported, setSupported] = useState(true);
  const [micBlocked, setMicBlocked] = useState(false);
  const [armed, setArmed] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locError, setLocError] = useState("");
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [demo, setDemo] = useState(true);
  const [showSetup, setShowSetup] = useState(false);
  const [notice, setNotice] = useState("");

  const recRef = useRef<any>(null);
  const wantListen = useRef(false);
  const speaking = useRef(false);
  const breathToken = useRef(0);
  const watchId = useRef<number | null>(null);
  const handlerRef = useRef<(t: string) => void>(() => {});

  // Load saved settings
  useEffect(() => {
    try {
      setContacts(JSON.parse(localStorage.getItem("sahay.contacts") || "[]"));
      setDemo(localStorage.getItem("sahay.demo") !== "off");
    } catch {
      /* ignore */
    }
    setSupported(!!getSR());
  }, []);

  const startRec = useCallback(() => {
    const r = recRef.current;
    if (!r || speaking.current) return;
    try {
      r.start();
    } catch {
      /* already running */
    }
  }, []);

  const stopRec = useCallback(() => {
    try {
      recRef.current?.abort();
    } catch {
      /* ignore */
    }
  }, []);

  // Set up recognition once
  useEffect(() => {
    const SR = getSR();
    if (!SR) return;
    const r = new SR();
    r.continuous = true;
    r.interimResults = true;
    r.lang = "en-IN";
    r.onstart = () => {
      if (!speaking.current) setStatus((s) => (s === "Alerting" ? s : "Listening"));
    };
    r.onresult = (e: any) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        const text: string = res[0].transcript;
        if (res.isFinal) {
          setHeard(text.trim());
          handlerRef.current(text.toLowerCase().trim());
        } else interim += text;
      }
      if (interim) setHeard(interim.trim() + "…");
    };
    r.onerror = (e: any) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        setMicBlocked(true);
        wantListen.current = false;
        setStatus("Idle");
      }
    };
    r.onend = () => {
      if (wantListen.current && !speaking.current) setTimeout(startRec, 250);
      else if (!speaking.current) setStatus("Idle");
    };
    recRef.current = r;
    return () => {
      wantListen.current = false;
      try {
        r.abort();
      } catch {
        /* ignore */
      }
    };
  }, [startRec]);

  const speak = useCallback(
    (text: string, onDone?: () => void) => {
      setSaid(text);
      const synth = typeof window !== "undefined" ? window.speechSynthesis : null;
      if (!synth) {
        onDone?.();
        return;
      }
      synth.cancel();
      speaking.current = true;
      stopRec();
      setStatus("Speaking");
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 0.92;
      u.pitch = 1;
      u.lang = "en-IN";
      const finish = () => {
        if (!speaking.current) return;
        speaking.current = false;
        setStatus("Listening");
        if (wantListen.current) startRec();
        onDone?.();
      };
      u.onend = finish;
      u.onerror = finish;
      synth.speak(u);
    },
    [startRec, stopRec],
  );

  const arm = useCallback(() => {
    wantListen.current = true;
    setArmed(true);
    startRec();
  }, [startRec]);

  const startLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocError("Location not available");
      return;
    }
    if (watchId.current !== null) return;
    watchId.current = navigator.geolocation.watchPosition(
      (p) => {
        setCoords({ lat: p.coords.latitude, lng: p.coords.longitude });
        setLocError("");
      },
      () => setLocError("Location blocked"),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 },
    );
  }, []);

  const startEmergency = useCallback(() => {
    breathToken.current++;
    setMode("asking");
    setType(null);
    startLocation();
    if (!armed && getSR()) arm();
    speak("I'm here. What happened?");
  }, [arm, armed, speak, startLocation]);

  const beginGuide = useCallback(
    (t: EmergencyType) => {
      breathToken.current++;
      setType(t);
      setStep(0);
      setMode("guiding");
      startLocation();
      const g = GUIDES[t];
      speak(`${g.intro} Step one. ${g.steps[0] ?? ""} Say next when ready.`);
    },
    [speak, startLocation],
  );

  const goStep = useCallback(
    (n: number) => {
      if (!type) return;
      const g = GUIDES[type];
      if (n >= g.steps.length) {
        setStep(g.steps.length);
        speak("That's all the steps. Keep going, help is on the way. Say stop to finish.");
        return;
      }
      setStep(n);
      speak(`Step ${n + 1}. ${g.steps[n] ?? ""}`);
    },
    [speak, type],
  );

  const startBreathing = useCallback(() => {
    const token = ++breathToken.current;
    setMode("breathing");
    const lines = [
      "You're safe with me. Let's breathe slowly together.",
      ...Array.from({ length: 4 }).flatMap(() => [
        "Breathe in... two... three... four.",
        "Hold... two... three... four.",
        "Breathe out slowly... two... three... four... five... six.",
      ]),
      "Well done. You're doing great. Say help if you need anything.",
    ];
    const next = (i: number) => {
      if (token !== breathToken.current || i >= lines.length) return;
      speak(lines[i] ?? "", () => setTimeout(() => next(i + 1), 1200));
    };
    next(0);
  }, [speak]);

  const stopAll = useCallback(() => {
    breathToken.current++;
    window.speechSynthesis?.cancel();
    speaking.current = false;
    setMode("home");
    setType(null);
    setStep(0);
    setSaid("Stopped. Say help if you need me.");
    setStatus(wantListen.current ? "Listening" : "Idle");
    if (wantListen.current) startRec();
  }, [startRec]);

  const mapsLink = coords ? `https://maps.google.com/?q=${coords.lat},${coords.lng}` : "";
  const alertText = `EMERGENCY: I need help${type ? ` (${GUIDES[type].title})` : ""}. ${
    mapsLink ? `My location: ${mapsLink}` : "Location unavailable."
  } — sent via Sahay`;

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 4000);
  };

  const callNumber = useCallback(
    (num: string, label: string) => {
      setStatus("Alerting");
      if (demo) {
        flash(`Demo: would call ${label} (${num})`);
        speak(`Demo mode. Calling ${label} now.`);
      } else {
        speak(`Calling ${label}.`);
        window.location.href = `tel:${num}`;
      }
    },
    [demo, speak],
  );

  const alertFamily = useCallback(
    (via: "sms" | "whatsapp" = "whatsapp", contact?: Contact) => {
      setStatus("Alerting");
      startLocation();
      const c = contact ?? contacts[0];
      if (!c) {
        speak("No emergency contacts saved. Calling one one two may be faster.");
        flash("No contacts saved — add them in Setup");
        return;
      }
      if (demo) {
        flash(`Demo: ${via === "sms" ? "SMS" : "WhatsApp"} alert to ${c.name}${mapsLink ? " with location" : ""}`);
        speak(`Demo mode. Alert sent to ${c.name}.`);
        return;
      }
      const body = encodeURIComponent(alertText);
      const digits = c.phone.replace(/[^\d]/g, "");
      speak(`Opening alert to ${c.name}.`);
      window.location.href =
        via === "sms" ? `sms:${c.phone}?&body=${body}` : `https://wa.me/${digits}?text=${body}`;
    },
    [alertText, contacts, demo, mapsLink, speak, startLocation],
  );

  // Voice command router (kept in a ref so recognition always sees fresh state)
  handlerRef.current = (t: string) => {
    if (hasAny(t, ["stop", "cancel", "ruko", "band karo"])) return stopAll();
    if (hasAny(t, ["call ambulance", "ambulance", "108"])) return callNumber("108", "ambulance");
    if (hasAny(t, ["call police", "police", "112"])) return callNumber("112", "emergency services");
    if (hasAny(t, ["alert my family", "alert family", "family", "message", "send alert"]))
      return alertFamily();
    if (hasAny(t, ["scared", "panic", "anxious", "dar lag"])) return startBreathing();

    if (mode === "guiding" && type) {
      if (hasAny(t, ["next", "done", "okay", "ok", "ho gaya", "aage"])) return goStep(step + 1);
      if (hasAny(t, ["repeat", "again", "what"])) return goStep(step);
      if (hasAny(t, ["back", "previous"])) return goStep(Math.max(0, step - 1));
    }
    if (mode === "breathing" && hasAny(t, ["done", "better", "okay"])) return stopAll();

    const detected = detectEmergency(t);
    if (detected && mode !== "guiding") return beginGuide(detected);
    if (detected && mode === "guiding" && detected !== type) return beginGuide(detected);

    if (mode === "home" && hasAny(t, WAKE_WORDS)) return startEmergency();
    if (mode === "asking")
      speak("Tell me: bleeding, not breathing, choking, fainted, burn, or unsafe.");
  };

  const saveContacts = (list: Contact[]) => {
    const clean = list.filter((c) => c.name.trim() && c.phone.trim());
    setContacts(clean);
    localStorage.setItem("sahay.contacts", JSON.stringify(clean));
  };
  const toggleDemo = () => {
    setDemo((d) => {
      localStorage.setItem("sahay.demo", d ? "off" : "on");
      return !d;
    });
  };

  const guide = type ? GUIDES[type] : null;
  const fallback = !supported || micBlocked;
  const inEmergency = mode !== "home";

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-5 bg-background px-5 pb-10 pt-5 text-foreground">
      {/* Top bar */}
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-baseline gap-2">
          <h1 className="text-3xl font-extrabold tracking-tight">Sahay</h1>
          {demo && (
            <span className="rounded-full bg-warning/20 px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-warning">
              Demo
            </span>
          )}
        </div>
        <StatusPill status={status} />
        {!inEmergency && (
          <button
            aria-label="Setup"
            onClick={() => setShowSetup(true)}
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground"
          >
            <Settings className="h-7 w-7" />
          </button>
        )}
      </header>

      {notice && (
        <div role="status" className="rounded-2xl bg-calm/20 px-4 py-3 text-lg font-semibold text-calm">
          {notice}
        </div>
      )}

      {fallback && (
        <div className="rounded-2xl border-2 border-warning bg-warning/10 p-4 text-lg font-semibold text-warning">
          <MicOff className="mb-1 inline h-6 w-6" />{" "}
          {micBlocked
            ? "Microphone is blocked. Tap an emergency below."
            : "Voice isn't supported here. Tap an emergency below."}
        </div>
      )}

      {/* Main stage */}
      {mode === "home" && (
        <section className="flex flex-col items-center gap-6 py-6 text-center">
          <button
            aria-label={armed ? "Start emergency" : "Start listening"}
            onClick={() => (armed || fallback ? startEmergency() : arm())}
            className="relative flex h-60 w-60 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-glow"
          >
            <span className="absolute inset-0 animate-ping rounded-full bg-primary/30" />
            <span className="absolute -inset-4 animate-pulse rounded-full border-4 border-primary/30" />
            <Mic className="relative h-28 w-28" strokeWidth={2.2} />
          </button>
          <p className="text-4xl font-extrabold leading-tight">Say “Help” to start</p>
          <p className="text-lg text-muted-foreground">
            {armed ? "I'm listening. Or tap the mic." : "Tap the mic once to turn on listening."}
          </p>
        </section>
      )}

      {mode === "asking" && (
        <section className="rounded-3xl bg-card p-6 text-center">
          <p className="text-4xl font-extrabold">What happened?</p>
          <p className="mt-2 text-lg text-muted-foreground">Speak, or tap below.</p>
        </section>
      )}

      {mode === "guiding" && guide && (
        <section className="rounded-3xl bg-card p-6">
          <p className="text-lg font-bold uppercase tracking-wider text-primary">
            {guide.title} · {Math.min(step + 1, guide.steps.length)}/{guide.steps.length}
          </p>
          <p className="mt-3 text-3xl font-bold leading-snug">
            {step < guide.steps.length ? guide.steps[step] : "All steps done. Keep going until help arrives."}
          </p>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <button onClick={() => goStep(step)} className={`${BTN} bg-secondary text-secondary-foreground`}>
              Repeat
            </button>
            <button onClick={() => goStep(step + 1)} className={`${BTN} bg-calm text-calm-foreground`}>
              Next <ChevronRight className="h-6 w-6" />
            </button>
          </div>
          <p className="mt-3 text-center text-muted-foreground">Say “next” or “done”</p>
        </section>
      )}

      {mode === "breathing" && (
        <section className="flex flex-col items-center gap-5 rounded-3xl bg-card p-8 text-center">
          <div className="h-40 w-40 animate-breathe rounded-full bg-calm/40" />
          <p className="text-3xl font-bold">Breathe with me</p>
          <p className="text-lg text-muted-foreground">{said}</p>
        </section>
      )}

      {/* Transcript */}
      {(armed || inEmergency) && (
        <section className="rounded-2xl border border-border p-4" aria-live="polite">
          <p className="text-sm font-bold uppercase tracking-wider text-muted-foreground">I heard</p>
          <p className="min-h-8 text-2xl font-semibold">{heard || "…"}</p>
          {said && mode !== "breathing" && (
            <>
              <p className="mt-3 text-sm font-bold uppercase tracking-wider text-muted-foreground">Sahay</p>
              <p className="text-lg text-foreground/80">{said}</p>
            </>
          )}
        </section>
      )}

      {/* Emergency type backup buttons */}
      {(mode === "home" || mode === "asking" || fallback) && (
        <section className="grid grid-cols-2 gap-3">
          {(Object.keys(GUIDES) as EmergencyType[]).map((k) => (
            <button
              key={k}
              onClick={() => beginGuide(k)}
              className={`${BTN} min-h-20 bg-secondary text-secondary-foreground`}
            >
              {GUIDES[k].title}
            </button>
          ))}
          <button
            onClick={startBreathing}
            className={`${BTN} col-span-2 bg-calm/20 text-calm`}
          >
            <Wind className="h-6 w-6" /> I'm scared — breathe
          </button>
        </section>
      )}

      {/* Alert panel */}
      {inEmergency && (
        <section className="flex flex-col gap-3 rounded-3xl border-2 border-primary/50 p-4">
          <div className="flex items-center gap-2 text-lg font-bold">
            <MapPin className="h-6 w-6 shrink-0 text-primary" />
            <span className="min-w-0 truncate">
              {coords
                ? `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`
                : locError || "Finding your location…"}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => callNumber("108", "ambulance")} className={`${BTN} bg-primary text-primary-foreground`}>
              <Phone className="h-6 w-6" /> 108
            </button>
            <button onClick={() => callNumber("112", "emergency services")} className={`${BTN} bg-primary text-primary-foreground`}>
              <Phone className="h-6 w-6" /> 112
            </button>
          </div>
          {contacts.length === 0 && (
            <p className="text-muted-foreground">No contacts saved yet.</p>
          )}
          {contacts.map((c) => (
            <div key={c.phone} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2">
              <span className="min-w-0 truncate text-lg font-semibold">{c.name}</span>
              <button aria-label={`SMS ${c.name}`} onClick={() => alertFamily("sms", c)} className={`${BTN} w-16 bg-secondary px-0 text-secondary-foreground`}>
                <MessageSquare className="h-6 w-6" />
              </button>
              <button onClick={() => alertFamily("whatsapp", c)} className={`${BTN} bg-calm px-4 text-base text-calm-foreground`}>
                WhatsApp
              </button>
            </div>
          ))}
          <p className="text-center text-muted-foreground">Say “call ambulance” or “alert my family”</p>
        </section>
      )}

      {/* Stop */}
      {(inEmergency || status === "Speaking") && (
        <button onClick={stopAll} className={`${BTN} min-h-20 border-4 border-foreground bg-background text-2xl`}>
          <Square className="h-7 w-7 fill-current" /> STOP
        </button>
      )}

      {showSetup && (
        <Setup
          contacts={contacts}
          demo={demo}
          onToggleDemo={toggleDemo}
          onSave={(l) => {
            saveContacts(l);
            setShowSetup(false);
          }}
          onClose={() => setShowSetup(false)}
        />
      )}
    </main>
  );
}

function StatusPill({ status }: { status: Status }) {
  const cls =
    status === "Listening"
      ? "bg-calm/20 text-calm"
      : status === "Speaking"
        ? "bg-info/20 text-info"
        : status === "Alerting"
          ? "bg-primary/25 text-primary"
          : "bg-secondary text-muted-foreground";
  return (
    <span role="status" className={`ml-auto flex items-center gap-2 rounded-full px-4 py-2 text-base font-bold ${cls}`}>
      <span className={`h-3 w-3 rounded-full bg-current ${status !== "Idle" ? "animate-pulse" : ""}`} />
      {status}
    </span>
  );
}

function Setup({
  contacts,
  demo,
  onToggleDemo,
  onSave,
  onClose,
}: {
  contacts: Contact[];
  demo: boolean;
  onToggleDemo: () => void;
  onSave: (c: Contact[]) => void;
  onClose: () => void;
}) {
  const [list, setList] = useState<Contact[]>(() => {
    const base = [...contacts];
    while (base.length < 3) base.push({ name: "", phone: "" });
    return base.slice(0, 3);
  });
  const update = (i: number, key: keyof Contact, v: string) =>
    setList((l) => l.map((c, j) => (j === i ? { ...c, [key]: v } : c)));

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-background">
      <div className="mx-auto flex max-w-md flex-col gap-5 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-3xl font-extrabold">Setup</h2>
          <button aria-label="Close" onClick={onClose} className="flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary">
            <X className="h-7 w-7" />
          </button>
        </div>
        <p className="text-lg text-muted-foreground">Emergency contacts (2–3). Saved only on this phone.</p>
        {list.map((c, i) => (
          <div key={i} className="flex flex-col gap-2 rounded-2xl bg-card p-4">
            <input
              aria-label={`Contact ${i + 1} name`}
              placeholder={`Contact ${i + 1} name`}
              value={c.name}
              onChange={(e) => update(i, "name", e.target.value)}
              className="min-h-16 rounded-xl border border-input bg-background px-4 text-xl"
            />
            <input
              aria-label={`Contact ${i + 1} phone`}
              placeholder="Phone with country code, e.g. +91…"
              inputMode="tel"
              value={c.phone}
              onChange={(e) => update(i, "phone", e.target.value)}
              className="min-h-16 rounded-xl border border-input bg-background px-4 text-xl"
            />
          </div>
        ))}
        <button
          role="switch"
          aria-checked={demo}
          onClick={onToggleDemo}
          className={`${BTN} justify-between bg-card text-card-foreground`}
        >
          <span>Demo mode</span>
          <span className={`rounded-full px-4 py-1 text-base ${demo ? "bg-warning text-background" : "bg-secondary"}`}>
            {demo ? "ON — nothing is sent" : "OFF — real alerts"}
          </span>
        </button>
        <button onClick={() => onSave(list)} className={`${BTN} bg-primary text-primary-foreground`}>
          Save
        </button>
      </div>
    </div>
  );
}
