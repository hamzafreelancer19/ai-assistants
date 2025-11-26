import { Message } from '../types';

interface MessageHistoryProps {
  messages: Message[];
}

export const MessageHistory = ({ messages }: MessageHistoryProps) => {
  return (
    <div className="w-full max-w-4xl mx-auto mt-8 p-6 bg-gray-800/50 backdrop-blur-sm rounded-2xl border border-gray-700 max-h-96 overflow-y-auto">
      {messages.length === 0 ? (
        <p className="text-gray-500 text-center italic">Conversation khatam hone ke baad yahan dikhega...</p>
      ) : (
        <div className="space-y-4">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] px-4 py-3 rounded-2xl ${
                  message.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-700 text-gray-100'
                }`}
              >
                <p className="text-sm font-medium mb-1">
                  {message.role === 'user' ? 'Aap' : 'Pressa'}
                </p>
                <p className="leading-relaxed">{message.content}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};