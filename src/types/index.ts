export interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface VoiceState {
  isListening: boolean;
  isSpeaking: boolean;
  transcript: string;
}