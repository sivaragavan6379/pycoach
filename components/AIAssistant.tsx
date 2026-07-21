import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, LayoutPanel } from '../types';
import { BotIcon, VolumeIcon, BugIcon, StopIcon, MicIcon } from './Icons';
import { generateExplanation, askPyCoach, getVideoRecommendations, fixCode } from '../services/geminiService';

interface AIAssistantProps {
  currentCode: string;
  onRunCode: () => void;
  onPanelChange: (panel: LayoutPanel) => void;
}

const LANGUAGES = [
  { code: 'English', label: 'English', bcp47: 'en-US' },
  { code: 'Hindi', label: 'Hindi (हिन्दी)', bcp47: 'hi-IN' },
  { code: 'Tamil', label: 'Tamil (தமிழ்)', bcp47: 'ta-IN' },
  { code: 'Telugu', label: 'Telugu (తెలుగు)', bcp47: 'te-IN' },
  { code: 'Kannada', label: 'Kannada (ಕನ್ನಡ)', bcp47: 'kn-IN' },
  { code: 'Malayalam', label: 'Malayalam (മലയാളം)', bcp47: 'ml-IN' },
  { code: 'Bengali', label: 'Bengali (বাংলা)', bcp47: 'bn-IN' },
  { code: 'Japanese', label: 'Japanese (日本語)', bcp47: 'ja-JP' },
  { code: 'Spanish', label: 'Spanish (Español)', bcp47: 'es-ES' },
  { code: 'French', label: 'French (Français)', bcp47: 'fr-FR' },
];

// Multilingual keywords for voice commands
const COMMAND_KEYWORDS: Record<string, { run: string[], explain: string[], fix: string[], course: string[], explorer: string[] }> = {
  'default': {
    run: ['run code', 'execute', 'start program', 'run'],
    explain: ['explain', 'what does this do', 'tell me about'],
    fix: ['fix', 'debug', 'solve', 'error'],
    course: ['open course', 'go to course', 'learn', 'lesson'],
    explorer: ['explorer', 'files', 'project', 'sidebar']
  },
  'Hindi': {
    run: ['run', 'chalao', 'चलाओ', 'रन', 'execute'],
    explain: ['samjhao', 'samjao', 'explain', 'समझाओ', 'arth'],
    fix: ['fix', 'theek', 'sahi', 'sudharo', 'ठीक', 'सही', 'debug'],
    course: ['course', 'padhai', 'कोर्स', 'seekhna'],
    explorer: ['file', 'explorer', 'folder']
  },
  'Tamil': {
    run: ['run', 'oodu', 'iyakku', 'இயக்கு', 'ரன்'],
    explain: ['vilakku', 'vivari', 'விளக்கு', 'artham'],
    fix: ['sari', 'thiruthu', 'சரி', 'fix', 'bug'],
    course: ['course', 'padam', 'பாடம்'],
    explorer: ['file', 'kovai', 'கோப்பு']
  },
  'Japanese': {
    run: ['jikko', '実行', 'run', 'ugokashite'],
    explain: ['setsumei', '説明', 'oshiete'],
    fix: ['shuusei', 'naoshite', '修正', 'naose'],
    course: ['course', 'kousu', 'benkyou', 'コース'],
    explorer: ['file', 'fairu', 'ファイル']
  }
};

const AIAssistant: React.FC<AIAssistantProps> = ({ currentCode, onRunCode, onPanelChange }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: '1', role: 'model', text: "Hi! I'm PyCoach. I can explain your code, teach you concepts, or find videos for you. You can also use voice commands like 'Run Code' or 'Open Course'!" }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedLang, setSelectedLang] = useState('English');
  const [voiceLang, setVoiceLang] = useState('English'); // Separate state for voice output
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Sync voice language when text language changes, but allow manual override later
  useEffect(() => {
    setVoiceLang(selectedLang);
  }, [selectedLang]);

  // Ensure voices are loaded
  useEffect(() => {
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        setAvailableVoices(voices);
      }
    };
    
    // Some browsers load voices asynchronously
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  // Cleanup speech on unmount
  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      
      // Clean up text for better speech
      let cleanText = text.replace(/```[\s\S]*?```/g, "Code block omitted.");
      cleanText = cleanText.replace(/[*#_]/g, ''); // Remove markdown syntax
      cleanText = cleanText.replace(/`([^`]+)`/g, '$1'); // Read inline code as normal text
      
      const utterance = new SpeechSynthesisUtterance(cleanText);
      const langConfig = LANGUAGES.find(l => l.code === voiceLang) || LANGUAGES[0];
      
      // Use loaded voices or fetch fresh directly from window
      let voices = window.speechSynthesis.getVoices();
      if (voices.length === 0 && availableVoices.length > 0) {
        voices = availableVoices;
      }
      
      // Robust Voice Selection (Case-insensitive, supports '_' -> '-', and searches voice names):
      const cleanLangTag = (l: string) => l.toLowerCase().replace('_', '-');
      const targetLang = cleanLangTag(langConfig.bcp47); // e.g. 'ta-in'
      const targetBase = targetLang.split('-')[0];       // e.g. 'ta'
      const targetLabel = langConfig.label.toLowerCase(); // e.g. 'tamil (தமிழ்)'
      const targetCode = langConfig.code.toLowerCase();   // e.g. 'tamil'

      const matchingVoice = 
        voices.find(v => cleanLangTag(v.lang) === targetLang) || 
        voices.find(v => {
          const vName = v.name.toLowerCase();
          return vName.includes(targetCode) || vName.includes(targetBase) || targetLabel.includes(vName);
        }) ||
        voices.find(v => cleanLangTag(v.lang).startsWith(targetBase)) ||
        voices.find(v => cleanLangTag(v.lang) === 'en-in' || cleanLangTag(v.lang).startsWith('en')); // fallback

      if (matchingVoice) {
        console.log(`Using matching voice: ${matchingVoice.name} (${matchingVoice.lang}) for language: ${voiceLang}`);
        utterance.voice = matchingVoice;
      } else {
        console.warn(`No specific voice found for ${voiceLang}, falling back to default browser selection.`);
      }
      
      utterance.lang = langConfig.bcp47;
      
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    }
  };

  const startListening = () => {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      alert("Speech recognition is not supported in this browser.");
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    
    const langConfig = LANGUAGES.find(l => l.code === selectedLang) || LANGUAGES[0];
    recognition.lang = langConfig.bcp47;
    
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
      setIsListening(true);
      stopSpeaking();
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error", event.error);
      setIsListening(false);
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      handleVoiceCommand(transcript);
    };

    recognition.start();
  };

  const handleVoiceCommand = (transcript: string) => {
    const lower = transcript.toLowerCase();
    
    // Get keywords for current language, fallback to English (default)
    const keywords = COMMAND_KEYWORDS[selectedLang] || COMMAND_KEYWORDS['default'];
    const defaultKeywords = COMMAND_KEYWORDS['default'];

    const hasKeyword = (list: string[]) => list.some(k => lower.includes(k.toLowerCase()));
    
    // Check both local language keywords AND English keywords (for hybrid usage)
    const isRun = hasKeyword(keywords.run) || hasKeyword(defaultKeywords.run);
    const isExplain = hasKeyword(keywords.explain) || hasKeyword(defaultKeywords.explain);
    const isFix = hasKeyword(keywords.fix) || hasKeyword(defaultKeywords.fix);
    const isCourse = hasKeyword(keywords.course) || hasKeyword(defaultKeywords.course);
    const isExplorer = hasKeyword(keywords.explorer) || hasKeyword(defaultKeywords.explorer);

    // Command Parsing Logic
    if (isRun) {
      onRunCode();
      setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: "✅ Executing code..." }]);
      return;
    }
    
    if (isExplain) {
      handleExplainCode();
      return;
    }

    if (isFix) {
      handleFixCode();
      return;
    }

    if (isCourse) {
      onPanelChange(LayoutPanel.COURSE);
      setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: "📂 Opening Course View." }]);
      return;
    }

    if (isExplorer) {
      onPanelChange(LayoutPanel.EXPLORER);
      setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: "📂 Opening File Explorer." }]);
      return;
    }

    // If no command matched, treat as chat input
    processMessage(transcript);
  };

  const processMessage = async (text: string) => {
    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text: text };
    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);

    let responseText = '';
    let groundings: { uri: string; title: string }[] | undefined = [];

    if (text.toLowerCase().includes('video') || text.toLowerCase().includes('watch') || text.toLowerCase().includes('youtube')) {
      const res = await getVideoRecommendations(text, selectedLang);
      responseText = res.text;
      groundings = res.urls;
    } else {
      responseText = await askPyCoach(text, selectedLang);
    }

    setMessages(prev => [...prev, { 
      id: (Date.now() + 1).toString(), 
      role: 'model', 
      text: responseText,
      groundingUrls: groundings
    }]);
    setIsLoading(false);
  };

  const handleSend = async () => {
    if (!input.trim()) return;
    if (isSpeaking) stopSpeaking();
    
    setInput('');
    await processMessage(input);
  };

  const handleExplainCode = async () => {
    if (!currentCode.trim()) return;
    if (isSpeaking) stopSpeaking();
    
    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text: `Please explain my current code in ${selectedLang}.` };
    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);

    const explanation = await generateExplanation(currentCode, selectedLang);
    setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), role: 'model', text: explanation }]);
    setIsLoading(false);
  };

  const handleFixCode = async () => {
    if (!currentCode.trim()) return;
    if (isSpeaking) stopSpeaking();

    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text: `Find bugs and fix my code in ${selectedLang}.` };
    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);

    const fix = await fixCode(currentCode, selectedLang);
    setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), role: 'model', text: fix }]);
    setIsLoading(false);
  };

  return (
    <div className="flex flex-col h-full bg-[#1e1e1e] text-gray-300">
      {/* Header */}
      <div className="p-3 border-b border-[#333] flex flex-col gap-2 bg-[#252526]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BotIcon />
            <span className="font-semibold text-sm">AI Coach</span>
          </div>
          <div className="flex items-center gap-2">
            {isSpeaking && (
              <button 
                onClick={stopSpeaking}
                className="flex items-center gap-1 bg-red-900/50 hover:bg-red-900/80 text-red-200 text-xs px-2 py-1 rounded animate-pulse"
              >
                <StopIcon /> Stop
              </button>
            )}
            
            {/* Text Language Selector */}
            <div className="flex flex-col items-end">
                <span className="text-[10px] text-gray-500 uppercase leading-none mb-0.5">Text</span>
                <select 
                value={selectedLang}
                onChange={(e) => {
                    setSelectedLang(e.target.value);
                }}
                className="bg-[#1e1e1e] text-xs text-gray-300 border border-[#444] rounded px-1 py-1 focus:outline-none focus:border-blue-500 w-[100px]"
                >
                {LANGUAGES.map(lang => (
                    <option key={lang.code} value={lang.code}>{lang.label}</option>
                ))}
                </select>
            </div>

            {/* Voice Language Selector */}
            <div className="flex flex-col items-end">
                <span className="text-[10px] text-gray-500 uppercase leading-none mb-0.5">Voice</span>
                <select 
                value={voiceLang}
                onChange={(e) => {
                    setVoiceLang(e.target.value);
                    stopSpeaking();
                }}
                className="bg-[#1e1e1e] text-xs text-blue-300 border border-[#444] rounded px-1 py-1 focus:outline-none focus:border-blue-500 w-[100px]"
                >
                {LANGUAGES.map(lang => (
                    <option key={lang.code} value={lang.code}>{lang.label}</option>
                ))}
                </select>
            </div>
          </div>
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div className={`max-w-[90%] rounded-lg p-3 ${
              msg.role === 'user' ? 'bg-blue-600 text-white' : 'bg-[#2d2d2d] text-gray-200 border border-[#444]'
            }`}>
              <div className="whitespace-pre-wrap text-sm leading-relaxed">
                 {msg.text}
              </div>
              
              {msg.role === 'model' && (
                <div className="mt-2 flex gap-2">
                   <button 
                    onClick={() => speakText(msg.text)} 
                    className="p-1 hover:bg-[#3e3e3e] rounded text-gray-400 hover:text-white transition-colors flex items-center gap-1 text-xs" 
                    title={`Read Aloud in ${voiceLang}`}
                   >
                     <VolumeIcon /> <span className="opacity-50">Speak ({voiceLang})</span>
                   </button>
                </div>
              )}

              {msg.groundingUrls && msg.groundingUrls.length > 0 && (
                <div className="mt-3 pt-2 border-t border-gray-600">
                  <p className="text-xs font-bold mb-1">Recommended Resources:</p>
                  <ul className="space-y-1">
                    {msg.groundingUrls.map((url, i) => (
                      <li key={i}>
                        <a href={url.uri} target="_blank" rel="noopener noreferrer" className="text-blue-300 hover:underline text-xs flex items-center gap-1">
                          ▶ {url.title || 'Watch Video'}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        ))}
        {isLoading && <div className="text-xs text-gray-500 animate-pulse ml-2">PyCoach is thinking ({selectedLang})...</div>}
        <div ref={scrollRef} />
      </div>

      {/* Footer / Input Area */}
      <div className="p-4 border-t border-[#333] space-y-3 bg-[#1e1e1e]">
        <div className="grid grid-cols-2 gap-2">
          <button 
            onClick={handleExplainCode}
            disabled={isLoading}
            className="py-2 bg-[#2d2d2d] hover:bg-[#3d3d3d] text-xs font-medium text-blue-300 rounded border border-blue-900/30 transition-colors disabled:opacity-50"
          >
            ✨ Explain Code
          </button>
          <button 
            onClick={handleFixCode}
            disabled={isLoading}
            className="py-2 bg-[#2d2d2d] hover:bg-[#3d3d3d] text-xs font-medium text-green-400 rounded border border-green-900/30 transition-colors flex items-center justify-center gap-1 disabled:opacity-50"
          >
             <BugIcon /> Fix Code
          </button>
        </div>
        
        <div className="flex gap-2 items-center">
          <button
             onClick={startListening}
             disabled={isLoading || isListening}
             className={`p-2 rounded-full border transition-all ${isListening ? 'bg-red-600 border-red-500 animate-pulse text-white' : 'bg-[#2d2d2d] border-[#444] text-gray-400 hover:text-white hover:border-gray-300'}`}
             title={isListening ? "Listening..." : "Click to Speak"}
          >
            <MicIcon />
          </button>
          <input 
            type="text" 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder={isListening ? "Listening..." : `Ask in ${selectedLang}...`}
            className="flex-1 bg-[#2d2d2d] border border-[#444] rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500 transition-colors placeholder-gray-500"
          />
          <button 
            onClick={handleSend}
            disabled={isLoading || !input}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm font-medium transition-colors disabled:opacity-50"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
};

export default AIAssistant;