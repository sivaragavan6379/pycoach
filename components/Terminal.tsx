import React, { useRef, useEffect } from 'react';
import { TerminalLog } from '../types';

interface TerminalProps {
  logs: TerminalLog[];
}

const Terminal: React.FC<TerminalProps> = ({ logs }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  return (
    <div className="h-full w-full bg-[#1e1e1e] border-t border-[#333] flex flex-col font-mono text-sm">
      <div className="px-4 py-2 bg-[#252526] text-xs uppercase text-gray-400 font-semibold tracking-wider flex justify-between">
        <span>Terminal</span>
        <span className="text-xs text-gray-500">Python 3.11 (Pyodide)</span>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-1">
        {logs.map((log, idx) => (
          <div key={idx} className={`break-words whitespace-pre-wrap ${
            log.type === 'stderr' ? 'text-red-400' : 
            log.type === 'system' ? 'text-blue-400 italic' : 
            'text-gray-300'
          }`}>
            <span className="opacity-50 select-none mr-2">{'>'}</span>
            {log.content}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
};

export default Terminal;