import { ZH_WHEEL_SEGMENTS, type ZhLastEvent } from "@/lib/zakrecone-haslo";

// Nagrania powstały w scripts/zakrecone-haslo-dzwieki.py, więc nie wymagają licencji.
const FILES = [
  "klik", "kolo", "pole", "pole-duze", "bankrut", "pas", "litera",
  "pudlo", "samogloska", "haslo", "zle-haslo", "runda", "koniec",
] as const;
type SoundName = (typeof FILES)[number];

const VOLUME: Record<SoundName, number> = {
  klik: 0.4, kolo: 0.45, pole: 0.75, "pole-duze": 0.8, bankrut: 0.85, pas: 0.75, litera: 0.7,
  pudlo: 0.7, samogloska: 0.6, haslo: 0.9, "zle-haslo": 0.75, runda: 0.65, koniec: 0.9,
};

const SPIN_SECONDS = 6;
const SEGMENT_ANGLE = 360 / ZH_WHEEL_SEGMENTS.length;
const BIG_VALUE = 700;
// Kolejne trafienia tej samej litery brzmią coraz wyżej: gama pentatoniczna w półtonach.
const LETTER_STEPS = [0, 2, 4, 7, 9, 12, 14, 16];
const LETTER_GAP = 0.17;

// Ta sama krzywa co w animacji koła: cubic-bezier(.08, .72, .08, 1).
function bezier(a: number, b: number, s: number) {
  return 3 * (1 - s) ** 2 * s * a + 3 * (1 - s) * s ** 2 * b + s ** 3;
}

// Chwile, w których kolejne kołki mijają wskaźnik.
export function wheelClickTimes(totalAngle: number, minGap = 0.032) {
  const times: number[] = [];
  let peg = SEGMENT_ANGLE / 2;
  for (let step = 0; step <= 4000 && peg < totalAngle; step += 1) {
    const s = step / 4000;
    if (bezier(0.72, 1, s) * totalAngle < peg) continue;
    const time = bezier(0.08, 0.08, s) * SPIN_SECONDS;
    if (!times.length || time - times[times.length - 1] >= minGap) times.push(time);
    while (peg <= bezier(0.72, 1, s) * totalAngle) peg += SEGMENT_ANGLE;
  }
  return times;
}

export function createZhSounds() {
  const AudioContextClass = window.AudioContext
    ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return null;

  const context = new AudioContextClass();
  const limiter = context.createDynamicsCompressor();
  limiter.connect(context.destination);
  const master = context.createGain();
  master.gain.value = 0.8;
  master.connect(limiter);

  const buffers = new Map<SoundName, AudioBuffer>();
  const loading = Promise.all(FILES.map(async (name) => {
    try {
      const response = await fetch(`/zakrecone-haslo/audio/${name}.mp3`);
      if (!response.ok) return;
      const bytes = await response.arrayBuffer();
      buffers.set(name, await new Promise((resolve, reject) => context.decodeAudioData(bytes, resolve, reject)));
    } catch {
      // Brak jednego dźwięku nie może zatrzymać gry.
    }
  }));

  let segment = 0;
  let playing: AudioBufferSourceNode[] = [];

  function play(name: SoundName, delay = 0, semitones = 0, volume = 1) {
    const buffer = buffers.get(name);
    if (!buffer) return;
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    source.playbackRate.value = 2 ** (semitones / 12);
    gain.gain.value = VOLUME[name] * volume;
    source.connect(gain);
    gain.connect(master);
    source.start(context.currentTime + delay);
    playing.push(source);
    source.onended = () => { playing = playing.filter((item) => item !== source); };
  }

  function stop() {
    for (const source of playing) {
      try { source.stop(); } catch { /* już skończył */ }
    }
    playing = [];
  }

  // Zapamiętuje pole, od którego ruszy następny obrót.
  function remember(event: ZhLastEvent) {
    if (event?.segmentIndex != null) segment = event.segmentIndex;
  }

  function react(event: ZhLastEvent) {
    switch (event?.type) {
      case "spin":
      case "bankrupt":
      case "pass": {
        stop();
        const next = event.segmentIndex ?? segment;
        const angle = 5 * 360 + (((segment - next) * SEGMENT_ANGLE) % 360 + 360) % 360;
        remember(event);
        play("kolo");
        for (const time of wheelClickTimes(angle)) play("klik", time, Math.random() * 1.6 - 0.8, 0.55 + 0.45 * Math.min(1, time / 2));
        const landing = event.type === "bankrupt" ? "bankrut"
          : event.type === "pass" ? "pas"
          : (event.value ?? 0) >= BIG_VALUE ? "pole-duze" : "pole";
        play(landing, SPIN_SECONDS);
        return;
      }
      case "letter":
      case "vowel": {
        if (!event.correct) return play("pudlo");
        const vowel = event.type === "vowel";
        if (vowel) play("samogloska");
        const hits = Math.min(LETTER_STEPS.length, Math.max(1, event.count ?? 1));
        for (let hit = 0; hit < hits; hit += 1) play("litera", (vowel ? 0.35 : 0) + hit * LETTER_GAP, LETTER_STEPS[hit]);
        return;
      }
      case "solve":
        return play(event.correct ? "haslo" : "zle-haslo");
      case "round_start":
        return play("runda");
      case "game_over":
        stop();
        return play("koniec");
    }
  }

  return { context, loading, play, react, remember, stop };
}

export type ZhSounds = NonNullable<ReturnType<typeof createZhSounds>>;
