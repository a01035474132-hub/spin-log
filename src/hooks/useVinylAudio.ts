import { useCallback, useEffect, useRef, useState } from 'react';

export function useVinylAudio(chords: number[]) {
  const [isAudioOn, setIsAudioOn] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const crackleNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const oscillatorsRef = useRef<OscillatorNode[]>([]);

  const stopChords = useCallback(() => {
    oscillatorsRef.current.forEach((osc) => {
      try {
        osc.stop();
      } catch {
        // Ignore already stopped oscillators
      }
    });
    oscillatorsRef.current = [];
  }, []);

  const startChords = useCallback(
    (chordFreqs: number[]) => {
      stopChords();
      const ctx = audioCtxRef.current;
      const master = masterGainRef.current;
      if (!ctx || !master) return;

      const freqs = chordFreqs.length > 0 ? chordFreqs : [261.63, 329.63, 392.0];
      freqs.forEach((freq) => {
        const osc = ctx.createOscillator();
        const oscGain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        oscGain.gain.setValueAtTime(0.028, ctx.currentTime);
        osc.connect(oscGain);
        oscGain.connect(master);
        osc.start();
        oscillatorsRef.current.push(osc);
      });
    },
    [stopChords]
  );

  const stopAudio = useCallback(() => {
    if (crackleNodeRef.current) {
      try {
        crackleNodeRef.current.stop();
      } catch {
        // Ignore
      }
      crackleNodeRef.current = null;
    }
    stopChords();
    setIsAudioOn(false);
  }, [stopChords]);

  const startAudio = useCallback(() => {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.16, ctx.currentTime);
    master.connect(ctx.destination);
    masterGainRef.current = master;

    const bufferSize = ctx.sampleRate * 3;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const r = Math.random();
      output[i] = r > 0.9985 ? Math.random() * 0.42 - 0.21 : Math.random() * 0.014 - 0.007;
    }

    const crackle = ctx.createBufferSource();
    crackle.buffer = noiseBuffer;
    crackle.loop = true;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 1750;

    crackle.connect(bandpass);
    bandpass.connect(master);
    crackle.start();
    crackleNodeRef.current = crackle;

    startChords(chords);
    setIsAudioOn(true);
  }, [chords, startChords]);

  const toggleAudio = useCallback(() => {
    if (isAudioOn) {
      stopAudio();
      return false;
    }
    startAudio();
    return true;
  }, [isAudioOn, startAudio, stopAudio]);

  // Update drone chords smoothly when album changes while audio is active
  useEffect(() => {
    if (isAudioOn) {
      startChords(chords);
    }
  }, [chords, isAudioOn, startChords]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (crackleNodeRef.current) {
        try {
          crackleNodeRef.current.stop();
        } catch {
          // Ignore
        }
      }
      oscillatorsRef.current.forEach((osc) => {
        try {
          osc.stop();
        } catch {
          // Ignore
        }
      });
      if (audioCtxRef.current) {
        void audioCtxRef.current.close();
      }
    };
  }, []);

  return { isAudioOn, toggleAudio };
}
