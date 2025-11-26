import { useEffect, useRef, useState } from 'react';

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
  }
}

type PermissionState = 'prompt' | 'granted' | 'denied';

export const useSpeechRecognition = (onTranscript: (text: string) => void) => {
  const [isListening, setIsListening] = useState(false);
  const [permissionState, setPermissionState] = useState<PermissionState>('prompt');
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const autoStartedRef = useRef(false);
  const permissionRef = useRef<PermissionState>('prompt');
  const lastErrorRef = useRef<string | null>(null);

  const updatePermissionState = (state: PermissionState) => {
    permissionRef.current = state;
    setPermissionState(state);
  };

  const requestMicrophonePermission = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      return true;
    }

    try {
      // Ensure there's an audio input device available before prompting
      if (navigator.mediaDevices?.enumerateDevices) {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const hasAudio = devices.some(d => d.kind === 'audioinput');
        if (!hasAudio) {
          updatePermissionState('denied');
          setError('Microphone device nahi mila. Please connect a mic.');
          return false;
        }
      }

      await navigator.mediaDevices.getUserMedia({ audio: true });
      updatePermissionState('granted');
      setError(null);
      return true;
    } catch (err) {
      console.error('Microphone permission rejected:', err);
      updatePermissionState('denied');
      setError('Mic access deny hai. Browser settings mein ja kar allow karein.');
      return false;
    }
  };

  const hasAudioInput = async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return true;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      return devices.some(d => d.kind === 'audioinput');
    } catch (err) {
      console.warn('enumerateDevices failed', err);
      return true;
    }
  };

  const startListening = async () => {
    if (!recognitionRef.current) {
      setError('Speech recognition initialize nahi hui.');
      return;
    }

    // Prevent attempting to start if already listening
    if (isListening) {
      return;
    }

    if (permissionRef.current !== 'granted') {
      const granted = await requestMicrophonePermission();
      if (!granted) {
        return;
      }
    }

    // Check physical device presence
    const hasMic = await hasAudioInput();
    if (!hasMic) {
      setError('Microphone device not found. Please connect a mic.');
      return;
    }

    try {
      setError(null);
      lastErrorRef.current = null;
      recognitionRef.current.start();
    } catch (err) {
      console.error('Failed to start recognition:', err);
      const msg = (err as Error).message || String(err);
      if (msg.includes('InvalidStateError') || msg.toLowerCase().includes('invalid state')) {
        // Likely already started or in a transient state — ignore duplicate starts
        return;
      }
      setError('Speech recognition start karne mein issue aa gaya.');
    }
  };

  const stopListening = () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
    }
  };

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      console.error('Speech Recognition not supported');
      setError('Speech recognition browser mein supported nahi hai.');
      return;
    }

    const isSecure = window.isSecureContext || window.location.hostname === 'localhost';
    if (!isSecure) {
      const message = 'Mic sirf HTTPS ya localhost pe kaam karta hai.';
      console.error(message);
      setError(message);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'ur-PK';

    recognition.onstart = () => {
      setIsListening(true);
      lastErrorRef.current = null;
    };

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
      }

      const transcript = Array.from(event.results)
        .slice(event.resultIndex)
        .map(result => result[0].transcript)
        .join('');

      if (event.results[event.resultIndex].isFinal) {
        onTranscript(transcript);

        silenceTimerRef.current = setTimeout(() => {
          setIsListening(false);
        }, 2000);
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.error('Speech recognition error:', event.error);
      lastErrorRef.current = event.error;

      switch (event.error) {
        case 'not-allowed':
          updatePermissionState('denied');
          setError('Mic permission block hai. Please lock icon se allow karein.');
          recognition.stop();
          return;

        case 'audio-capture':
          setError('Mic nahi mila ya kisi aur app mein busy hai. Device settings check Karein.');
          recognition.stop();
          return;

        case 'aborted':
          // user/browser cancelled capture; clear any visible error and don't spam restarts
          setError(null);
          return;

        case 'no-speech':
          // brief restart on no-speech to keep session alive
          try {
            recognition.stop();
          } catch (e) {
            /* ignore */
          }
          setTimeout(() => {
            try {
              if (recognitionRef.current && permissionRef.current === 'granted') {
                recognitionRef.current.start();
              }
            } catch (e) {
              console.warn('Restart after no-speech failed', e);
            }
          }, 1000);
          return;

        default:
          setError('Speech recognition mein issue aa gaya. Thori der baad try karein.');
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      if (
        recognitionRef.current &&
        permissionRef.current === 'granted' &&
        lastErrorRef.current !== 'audio-capture' &&
        lastErrorRef.current !== 'not-allowed'
      ) {
        setTimeout(() => {
          try {
            recognition.start();
          } catch (error) {
            console.error('Failed to restart recognition:', error);
          }
        }, 100);
      }
    };

    recognitionRef.current = recognition;

    const checkPermission = async () => {
      if (!navigator.permissions?.query) {
        return;
      }

      try {
        const status = await navigator.permissions.query({ name: 'microphone' as PermissionName });
        updatePermissionState(status.state as PermissionState);
        status.onchange = () => {
          updatePermissionState(status.state as PermissionState);
          if (status.state === 'granted') {
            setError(null);
          }
        };
        if (status.state === 'granted') {
          autoStartedRef.current = true;
          recognition.start();
        }
      } catch (err) {
        console.warn('Unable to read microphone permission:', err);
      }
    };

    checkPermission();

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
        recognitionRef.current = null;
      }
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
      }
    };
  }, [onTranscript]);

  useEffect(() => {
    if (permissionState === 'granted' && !autoStartedRef.current && recognitionRef.current) {
      autoStartedRef.current = true;
      recognitionRef.current.start();
    }
  }, [permissionState]);

  return { isListening, error, permissionState, startListening, stopListening };
};