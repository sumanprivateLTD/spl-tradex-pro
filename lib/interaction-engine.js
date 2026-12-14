
// ==========================================
// SPL TRADEX PRO
// ADVANCED GLOBAL INTERACTION ENGINE
// VERSION 1.0
// ==========================================

"use client";

// ==========================================
// 01. ENGINE CONFIGURATION
// ==========================================

const ENGINE_CONFIG = Object.freeze({
  masterVolume: 0.04,

  maxVolume: 0.1,

  cooldownMs: 100,

  maxActiveSounds: 6,

  defaultSound: false,

  defaultHaptics: false,
});

// ==========================================
// 02. PREMIUM SOUND PROFILES
// ==========================================

const SOUND_PROFILES = {
  click: {
    frequencies: [660],
    duration: 0.045,
    interval: 0,
    type: "sine",
    volume: 0.5,
  },

  navigation: {
    frequencies: [440, 660],
    duration: 0.07,
    interval: 0.045,
    type: "sine",
    volume: 0.55,
  },

  success: {
    frequencies: [523.25, 659.25, 783.99],
    duration: 0.13,
    interval: 0.08,
    type: "sine",
    volume: 0.8,
  },

  error: {
    frequencies: [330, 220],
    duration: 0.14,
    interval: 0.1,
    type: "triangle",
    volume: 0.7,
  },

  warning: {
    frequencies: [440, 440],
    duration: 0.12,
    interval: 0.17,
    type: "sine",
    volume: 0.75,
  },

  notification: {
    frequencies: [784, 1046.5],
    duration: 0.15,
    interval: 0.1,
    type: "sine",
    volume: 0.75,
  },

  deposit: {
    frequencies: [523.25, 659.25, 783.99, 1046.5],
    duration: 0.16,
    interval: 0.09,
    type: "sine",
    volume: 0.85,
  },

  withdrawal: {
    frequencies: [659.25, 783.99],
    duration: 0.15,
    interval: 0.11,
    type: "sine",
    volume: 0.7,
  },

  orderPlaced: {
    frequencies: [600, 800],
    duration: 0.08,
    interval: 0.07,
    type: "triangle",
    volume: 0.65,
  },

  orderExecuted: {
    frequencies: [523.25, 783.99, 1046.5],
    duration: 0.12,
    interval: 0.075,
    type: "sine",
    volume: 0.8,
  },

  orderCancelled: {
    frequencies: [660, 440],
    duration: 0.09,
    interval: 0.075,
    type: "sine",
    volume: 0.6,
  },

  priceAlert: {
    frequencies: [880, 660, 880],
    duration: 0.12,
    interval: 0.12,
    type: "sine",
    volume: 0.8,
  },

  securityAlert: {
    frequencies: [440, 330, 440],
    duration: 0.15,
    interval: 0.18,
    type: "triangle",
    volume: 0.85,
  },

  toggleOn: {
    frequencies: [660, 880],
    duration: 0.055,
    interval: 0.045,
    type: "sine",
    volume: 0.55,
  },

  toggleOff: {
    frequencies: [660, 440],
    duration: 0.055,
    interval: 0.045,
    type: "sine",
    volume: 0.55,
  },
};

// ==========================================
// 03. HAPTIC PROFILES
// ==========================================

const HAPTIC_PROFILES = {
  click: 8,

  navigation: 10,

  success: [12, 35, 18],

  error: [20, 40, 20, 40, 20],

  warning: [18, 45, 18],

  notification: [12, 40, 12],

  deposit: [15, 35, 25],

  withdrawal: [12, 35, 18],

  orderPlaced: 15,

  orderExecuted: [12, 30, 20],

  orderCancelled: 12,

  priceAlert: [15, 40, 15],

  securityAlert: [25, 45, 25, 45, 25],

  toggleOn: 8,

  toggleOff: 8,
};

// ==========================================
// 04. BROWSER ENVIRONMENT
// ==========================================

function isBrowser() {
  return (
    typeof window !== "undefined" &&
    typeof document !== "undefined"
  );
}

function isPageVisible() {
  return (
    isBrowser() &&
    document.visibilityState === "visible"
  );
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

// ==========================================
// 05. GLOBAL ENGINE STATE
// ==========================================

let audioContext = null;

let soundEnabled =
  ENGINE_CONFIG.defaultSound;

let hapticsEnabled =
  ENGINE_CONFIG.defaultHaptics;

let masterVolume =
  ENGINE_CONFIG.masterVolume;

let activeSounds = 0;

let lastSoundAt = 0;

let lastHapticAt = 0;

const activeNodes = new Set();

// ==========================================
// 06. DEVICE CAPABILITY DETECTION
// ==========================================

export function getInteractionCapabilities() {
  if (!isBrowser()) {
    return {
      audio: false,
      haptics: false,
    };
  }

  return {
    audio: Boolean(
      window.AudioContext ||
      window.webkitAudioContext
    ),

    haptics:
      typeof navigator.vibrate === "function",
  };
}

// ==========================================
// 07. AUDIO CONTEXT INITIALIZATION
// ==========================================

function getAudioContext() {
  if (!isBrowser()) return null;

  if (
    audioContext &&
    audioContext.state !== "closed"
  ) {
    return audioContext;
  }

  const AudioContextClass =
    window.AudioContext ||
    window.webkitAudioContext;

  if (!AudioContextClass) return null;

  try {
    audioContext = new AudioContextClass();

    return audioContext;
  } catch {
    return null;
  }
}

// ==========================================
// 08. UNLOCK AUDIO AFTER USER INTERACTION
// ==========================================

export async function unlockAudio() {
  if (!isPageVisible()) return false;

  const context = getAudioContext();

  if (!context) return false;

  try {
    if (context.state === "suspended") {
      await context.resume();
    }

    return context.state === "running";
  } catch {
    return false;
  }
}

// ==========================================
// 09. GLOBAL PREFERENCE CONFIGURATION
// ==========================================

export function configureInteractions({
  sound,
  haptics,
  volume,
} = {}) {
  if (typeof sound === "boolean") {
    soundEnabled = sound;

    if (!sound) {
      stopAllSounds();
    }
  }

  if (typeof haptics === "boolean") {
    hapticsEnabled = haptics;

    if (!haptics) {
      stopHaptics();
    }
  }

  if (Number.isFinite(volume)) {
    masterVolume = clamp(
      volume,
      0,
      ENGINE_CONFIG.maxVolume
    );
  }

  return getInteractionSettings();
}

export function getInteractionSettings() {
  return {
    sound: soundEnabled,
    haptics: hapticsEnabled,
    volume: masterVolume,
  };
}

// ==========================================
// 10. PREMIUM AUDIO TONE GENERATOR
// ==========================================

function createTone(
  context,
  frequency,
  startTime,
  duration,
  type,
  volume
) {
  if (
    activeSounds >=
    ENGINE_CONFIG.maxActiveSounds
  ) {
    return false;
  }

  let oscillator;
  let gain;

  try {
    oscillator = context.createOscillator();

    gain = context.createGain();

    oscillator.type = type;

    oscillator.frequency.setValueAtTime(
      frequency,
      startTime
    );

    const peak = Math.max(
      0.0001,
      volume
    );

    const attack = Math.min(
      0.015,
      duration / 3
    );

    gain.gain.setValueAtTime(
      0.0001,
      startTime
    );

    gain.gain.exponentialRampToValueAtTime(
      peak,
      startTime + attack
    );

    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      startTime + duration
    );

    oscillator.connect(gain);

    gain.connect(context.destination);

    const node = {
      oscillator,
      gain,
    };

    activeNodes.add(node);

    activeSounds += 1;

    oscillator.onended = () => {
      oscillator.disconnect();

      gain.disconnect();

      if (activeNodes.delete(node)) {
        activeSounds = Math.max(
          0,
          activeSounds - 1
        );
      }
    };

    oscillator.start(startTime);

    oscillator.stop(
      startTime + duration + 0.02
    );

    return true;
  } catch {
    if (oscillator) {
      try {
        oscillator.disconnect();
      } catch {}
    }

    if (gain) {
      try {
        gain.disconnect();
      } catch {}
    }

    for (const node of activeNodes) {
      if (node.oscillator === oscillator) {
        activeNodes.delete(node);

        activeSounds = Math.max(
          0,
          activeSounds - 1
        );
      }
    }

    return false;
  }
}

// ==========================================
// 11. PLAY PREMIUM SOUND
// ==========================================

export async function playSound(
  event = "click"
) {
  if (
    !soundEnabled ||
    !isPageVisible() ||
    masterVolume <= 0
  ) {
    return false;
  }

  const profile = SOUND_PROFILES[event];

  if (!profile) return false;

  const now = Date.now();

  if (
    now - lastSoundAt <
    ENGINE_CONFIG.cooldownMs
  ) {
    return false;
  }

  lastSoundAt = now;

  const unlocked = await unlockAudio();

  if (
    !unlocked ||
    !soundEnabled ||
    !isPageVisible() ||
    masterVolume <= 0
  ) {
    return false;
  }

  const context = audioContext;

  if (
    !context ||
    context.state !== "running"
  ) {
    return false;
  }

  if (
    activeSounds +
      profile.frequencies.length >
    ENGINE_CONFIG.maxActiveSounds
  ) {
    return false;
  }

  const startTime =
    context.currentTime + 0.005;

  const volume = clamp(
    masterVolume * profile.volume,
    0,
    ENGINE_CONFIG.maxVolume
  );

  let played = false;

  profile.frequencies.forEach(
    (frequency, index) => {
      const created = createTone(
        context,
        frequency,
        startTime +
          index * profile.interval,
        profile.duration,
        profile.type,
        volume
      );

      played = played || created;
    }
  );

  return played;
}

// ==========================================
// 12. SMART HAPTIC FEEDBACK
// ==========================================

export function playHaptic(
  event = "click"
) {
  if (
    !hapticsEnabled ||
    !isPageVisible()
  ) {
    return false;
  }

  if (
    typeof navigator.vibrate !== "function"
  ) {
    return false;
  }

  const pattern = HAPTIC_PROFILES[event];

  if (!pattern) return false;

  const now = Date.now();

  if (
    now - lastHapticAt <
    ENGINE_CONFIG.cooldownMs
  ) {
    return false;
  }

  lastHapticAt = now;

  try {
    return navigator.vibrate(pattern);
  } catch {
    return false;
  }
}

// ==========================================
// 13. UNIFIED INTERACTION FEEDBACK
// ==========================================

export async function playInteraction(
  event = "click",
  options = {}
) {
  const {
    sound = true,
    haptics = true,
  } = options;

  const hapticPlayed = haptics
    ? playHaptic(event)
    : false;

  const soundPlayed = sound
    ? await playSound(event)
    : false;

  return {
    event,
    soundPlayed,
    hapticPlayed,
  };
}

// ==========================================
// 14. STOP ACTIVE SOUNDS
// ==========================================

export function stopAllSounds() {
  for (const node of activeNodes) {
    try {
      node.oscillator.stop();
    } catch {}

    try {
      node.oscillator.disconnect();

      node.gain.disconnect();
    } catch {}
  }

  activeNodes.clear();

  activeSounds = 0;
}

// ==========================================
// 15. STOP HAPTIC FEEDBACK
// ==========================================

export function stopHaptics() {
  if (!isBrowser()) return;

  if (
    typeof navigator.vibrate === "function"
  ) {
    try {
      navigator.vibrate(0);
    } catch {}
  }
}

// ==========================================
// 16. RELEASE AUDIO RESOURCES
// ==========================================

export async function disposeInteractions() {
  stopAllSounds();

  stopHaptics();

  const context = audioContext;

  audioContext = null;

  lastSoundAt = 0;

  lastHapticAt = 0;

  if (
    context &&
    context.state !== "closed"
  ) {
    try {
      await context.close();
    } catch {}
  }
}

// ==========================================
// 17. GLOBAL INTERACTION SHORTCUTS
// ==========================================

export const interaction = Object.freeze({
  click: () =>
    playInteraction("click"),

  navigation: () =>
    playInteraction("navigation"),

  success: () =>
    playInteraction("success"),

  error: () =>
    playInteraction("error"),

  warning: () =>
    playInteraction("warning"),

  notification: () =>
    playInteraction("notification"),

  deposit: () =>
    playInteraction("deposit"),

  withdrawal: () =>
    playInteraction("withdrawal"),

  orderPlaced: () =>
    playInteraction("orderPlaced"),

  orderExecuted: () =>
    playInteraction("orderExecuted"),

  orderCancelled: () =>
    playInteraction("orderCancelled"),

  priceAlert: () =>
    playInteraction("priceAlert"),

  securityAlert: () =>
    playInteraction("securityAlert"),

  toggleOn: () =>
    playInteraction("toggleOn"),

  toggleOff: () =>
    playInteraction("toggleOff"),
});

// ==========================================
// END — SPL TRADEX PRO INTERACTION ENGINE
// ==========================================
