import { Mic, MicOff } from 'lucide-react';

interface AvatarProps {
  isListening: boolean;
  isSpeaking: boolean;
}

export const Avatar = ({ isListening, isSpeaking }: AvatarProps) => {
  return (
    <div className="relative">
      <div className={`relative rounded-full overflow-hidden border-4 transition-all duration-300 ${
        isSpeaking
          ? 'border-green-500 shadow-[0_0_40px_rgba(34,197,94,0.6)]'
          : isListening
          ? 'border-blue-500 shadow-[0_0_40px_rgba(59,130,246,0.6)]'
          : 'border-gray-700 shadow-[0_0_20px_rgba(0,0,0,0.3)]'
      }`}>
        <img
          src="/futuristic-portrait-young-girl-with-high-tech.jpg"
          alt="Pressa Avatar"
          className="w-64 h-64 object-cover"
        />
        {isSpeaking && (
          <div className="absolute inset-0 bg-green-500 opacity-20 animate-pulse"></div>
        )}
        {isListening && !isSpeaking && (
          <div className="absolute inset-0 bg-blue-500 opacity-20 animate-pulse"></div>
        )}
      </div>

      <div className={`absolute -bottom-2 -right-2 p-3 rounded-full transition-all duration-300 ${
        isListening
          ? 'bg-blue-500 shadow-[0_0_20px_rgba(59,130,246,0.8)]'
          : 'bg-gray-700 shadow-lg'
      }`}>
        {isListening ? (
          <Mic className="w-6 h-6 text-white animate-pulse" />
        ) : (
          <MicOff className="w-6 h-6 text-gray-400" />
        )}
      </div>
    </div>
  );
};