// Microphone to text, and text to voice, shared by English talk and group discussion.
import { useEffect, useRef, useState } from 'react';

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
export const canListen = Boolean(Recognition);

export function say(text, { onend, pitch = 1, rate = 1 } = {}) {
  if (!window.speechSynthesis) return onend?.();
  const voice = new SpeechSynthesisUtterance(text);
  Object.assign(voice, { lang: 'en-IN', pitch, rate });
  if (onend) {
    voice.onend = onend;
    // A voice that fails must not leave the app waiting. Cancelling on purpose is not a failure.
    voice.onerror = (e) => !['interrupted', 'canceled'].includes(e.error) && onend();
  }
  window.speechSynthesis.speak(voice);
}
export const hush = () => window.speechSynthesis?.cancel();

// onPhrase gets each finished phrase; "partial" is what you are saying right now.
export function useMic(onPhrase, onProblem) {
  const [on, setOn] = useState(false);
  const [partial, setPartial] = useState('');
  const active = useRef(null);
  const handler = useRef(onPhrase);
  handler.current = onPhrase;

  function stop() {
    const current = active.current;
    active.current = null;
    current?.abort();
    setOn(false);
    setPartial('');
  }

  function start() {
    if (!Recognition || active.current) return;
    const recognition = new Recognition();
    recognition.lang = 'en-IN';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (e) => {
      if (active.current !== recognition) return;
      let pending = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const words = e.results[i][0].transcript.trim();
        if (e.results[i].isFinal) handler.current(words);
        else pending += ` ${words}`;
      }
      setPartial(pending.trim());
    };
    recognition.onerror = (e) => {
      if (e.error === 'no-speech' || e.error === 'aborted') return;
      stop();
      onProblem?.(`Microphone problem (${e.error}). You can type instead.`);
    };
    recognition.onend = () => {
      if (active.current === recognition) recognition.start();
    };
    active.current = recognition;
    recognition.start();
    setOn(true);
  }

  useEffect(() => () => {
    active.current?.abort();
    active.current = null;
    hush();
  }, []);

  return { on, partial, start, stop };
}

export async function post(api, path, data) {
  const res = await fetch(`${api}/api/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error);
  return body;
}
