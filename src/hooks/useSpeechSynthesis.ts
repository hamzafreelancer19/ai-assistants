import { useCallback, useRef, useState } from 'react';

export const useSpeechSynthesis = () => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const speakInternal = useCallback((text: string, onComplete?: () => void) => {
    if (!('speechSynthesis' in window)) {
      onComplete?.();
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ur-PK';
    utterance.rate = 0.9;
    utterance.pitch = 1.1;

    utterance.onstart = () => {
      setIsSpeaking(true);
    };

    const handleComplete = () => {
      setIsSpeaking(false);
      onComplete?.();
    };

    utterance.onend = handleComplete;
    utterance.onerror = handleComplete;

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }, []);

  const speak = useCallback((text: string) => {
    speakInternal(text);
  }, [speakInternal]);

  const speakAsync = useCallback((text: string) => {
    return new Promise<void>((resolve) => {
      speakInternal(text, resolve);
    });
  }, [speakInternal]);

  const stop = useCallback(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, []);

  return { speak, speakAsync, stop, isSpeaking };
};