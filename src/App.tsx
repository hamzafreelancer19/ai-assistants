import { useEffect, useState, useCallback, useRef } from 'react';
import { Avatar } from './components/Avatar';
import { MessageHistory } from './components/MessageHistory';
import { useSpeechRecognition } from './hooks/useSpeechRecognition';
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis';
import { getGeminiResponse } from './services/gemini';
import { Message } from './types';

function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [hasGreeted, setHasGreeted] = useState(false);
  const [inputText, setInputText] = useState('');
  const conversationHistory = useRef<{ role: 'user' | 'model'; parts: { text: string }[] }[]>([]);

  const { speak, speakAsync, isSpeaking } = useSpeechSynthesis();

  const processMessage = useCallback(async (text: string) => {
    if (!text.trim() || isProcessing) return;

    setIsProcessing(true);
    setInputText('');

    const userMessage: Message = {
      role: 'user',
      content: text,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMessage]);

    conversationHistory.current.push({
      role: 'user',
      parts: [{ text }],
    });

    try {
      const responsePromise = getGeminiResponse(text, conversationHistory.current);

      // read the user's message aloud before responding
      await speakAsync(text);

      const response = await responsePromise;

      const assistantMessage: Message = {
        role: 'assistant',
        content: response,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, assistantMessage]);

      conversationHistory.current.push({
        role: 'model',
        parts: [{ text: response }],
      });

      await speakAsync(response);
    } catch (error) {
      console.error('Error getting response:', error);
      const errorMessage = 'Maaf, kuch galat ho gaya. Dobara koshish karein.';
      speak(errorMessage);
    } finally {
      setIsProcessing(false);
    }
  }, [isProcessing, speak]);

  const handleTranscript = useCallback(async (text: string) => {
    processMessage(text);
  }, [processMessage]);

  const handleSendMessage = () => {
    processMessage(inputText);
  };

  const {
    isListening,
    error: speechError,
    permissionState,
    startListening,
    stopListening,
  } = useSpeechRecognition(handleTranscript);

  useEffect(() => {
    if (!hasGreeted) {
      const greeting = 'Aoa Hamza Ali! Main Pressa hoon, aap ka AI voice assistant. Aap kia madad chahte hain?';
      setTimeout(() => {
        speak(greeting);
        setHasGreeted(true);
      }, 1000);
    }
  }, [hasGreeted, speak]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col items-center justify-center p-6">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-900/20 via-transparent to-transparent"></div>

      <div className="relative z-10 flex flex-col items-center space-y-8">
        <div className="text-center space-y-2 mb-4">
          <h1 className="text-5xl font-bold text-white tracking-tight">
          Parisa
          </h1>
          <p className="text-xl text-gray-400">
            AI Voice Assistant
          </p>
        </div>

        <Avatar isListening={isListening && !isSpeaking} isSpeaking={isSpeaking} />

        <div className="text-center space-y-2">
          <div className={`inline-flex items-center px-6 py-3 rounded-full text-sm font-medium transition-all duration-300 ${
            isSpeaking
              ? 'bg-green-500/20 text-green-400 border border-green-500/50'
              : isListening
              ? 'bg-blue-500/20 text-blue-400 border border-blue-500/50'
              : 'bg-gray-700/50 text-gray-400 border border-gray-600/50'
          }`}>
            {isSpeaking
              ? 'Bol rahi hoon...'
              : isListening
              ? 'Sun rahi hoon...'
              : 'Ready'}
          </div>

          <p className="text-gray-500 text-sm">
            {isSpeaking
              ? 'Jawab de rahi hoon'
              : isListening
              ? 'Aap kuch kahein'
              : 'Mic allow button dabayen'}
          </p>
          <div className="flex flex-col items-center gap-2 mt-2">
            <button
              onClick={isListening ? stopListening : startListening}
              className="px-4 py-2 rounded-full border border-blue-500/50 text-sm text-blue-200 hover:bg-blue-500/10 transition-colors"
            >
              {isListening
                ? 'Listening rok dein'
                : permissionState === 'granted'
                ? 'Listening start karein'
                : 'Mic allow karein'}
            </button>
            {speechError && (
              <p className="text-xs text-red-400 max-w-xs">{speechError}</p>
            )}
          </div>
        </div>

      </div>

      <MessageHistory messages={messages} />

      <div className="relative z-10 w-full max-w-4xl mx-auto mt-6 p-4 bg-gray-800/50 backdrop-blur-sm rounded-2xl border border-gray-700">
        <div className="flex gap-3">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
            placeholder="Kuch likho..."
            disabled={isProcessing}
            className="flex-1 px-4 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
          />
          <button
            onClick={handleSendMessage}
            disabled={isProcessing || !inputText.trim()}
            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors"
          >
            Bhejo
          </button>
        </div>
      </div>

      <div className="relative z-10 mt-8 text-center text-xs text-gray-600">
        <p>Powered by Gemini AI • Voice Recognition • Owned by Hamza Ali</p>
      </div>
    </div>
  );
}

export default App;
