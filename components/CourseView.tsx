import React from 'react';
import { PYTHON_COURSE } from '../constants';
import { CourseTopic } from '../types';
import { CheckIcon, PlayIcon } from './Icons';

interface CourseViewProps {
  onLoadExample: (code: string) => void;
  activeTopicId: string | null;
  onSelectTopic: (id: string) => void;
}

const CourseView: React.FC<CourseViewProps> = ({ onLoadExample, activeTopicId, onSelectTopic }) => {
  const activeTopic = PYTHON_COURSE.find(t => t.id === activeTopicId) || PYTHON_COURSE[0];

  return (
    <div className="h-full flex bg-[#1e1e1e]">
      {/* Sidebar List */}
      <div className="w-64 border-r border-[#333] overflow-y-auto bg-[#252526]">
        <div className="p-4 uppercase text-xs font-bold text-gray-500 tracking-wider">Curriculum</div>
        {PYTHON_COURSE.map((topic) => (
          <div 
            key={topic.id}
            onClick={() => onSelectTopic(topic.id)}
            className={`cursor-pointer p-3 border-l-2 text-sm transition-colors ${
              activeTopicId === topic.id 
                ? 'bg-[#37373d] border-blue-500 text-white' 
                : 'border-transparent text-gray-400 hover:bg-[#2a2d2e] hover:text-gray-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <span>{topic.title}</span>
              {topic.isCompleted && <CheckIcon />}
            </div>
            <div className="text-[10px] mt-1 text-gray-500">{topic.level}</div>
          </div>
        ))}
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto p-8">
        <h1 className="text-2xl font-bold text-white mb-2">{activeTopic.title}</h1>
        <div className="inline-block px-2 py-1 bg-blue-900/30 text-blue-300 text-xs rounded mb-6 border border-blue-900/50">
          {activeTopic.level}
        </div>

        <div className="prose prose-invert max-w-none mb-8">
          <p className="text-gray-300 leading-relaxed text-lg">
            {activeTopic.description}
          </p>
          <div className="my-6 p-4 bg-[#2d2d2d] rounded-lg border border-[#444] text-gray-300 shadow-sm">
            {activeTopic.content}
          </div>
        </div>

        {/* Main Example */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-lg font-semibold text-gray-200">Main Example</h3>
            <button 
              onClick={() => onLoadExample(activeTopic.exampleCode)}
              className="flex items-center gap-2 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs rounded transition-colors"
            >
              <PlayIcon /> Try in Editor
            </button>
          </div>
          <pre className="bg-[#111] p-4 rounded border border-[#333] text-sm font-mono text-gray-300 overflow-x-auto">
            {activeTopic.exampleCode}
          </pre>
        </div>

        {/* Additional Examples */}
        {activeTopic.additionalExamples && activeTopic.additionalExamples.length > 0 && (
          <div className="mb-8 border-t border-[#333] pt-6">
            <h3 className="text-lg font-semibold text-gray-200 mb-4">Additional Examples</h3>
            <div className="space-y-6">
              {activeTopic.additionalExamples.map((ex, idx) => (
                <div key={idx} className="bg-[#252526] rounded-lg border border-[#333] overflow-hidden">
                  <div className="p-3 bg-[#2d2d2d] border-b border-[#333] flex justify-between items-center">
                    <span className="font-medium text-sm text-gray-300">{ex.title}</span>
                    <button
                      onClick={() => onLoadExample(ex.code)}
                      className="text-xs bg-blue-900/30 text-blue-300 px-2 py-1 rounded hover:bg-blue-900/50 transition-colors"
                    >
                      Load Code
                    </button>
                  </div>
                  <div className="p-3">
                     <p className="text-sm text-gray-400 mb-2">{ex.description}</p>
                     <pre className="bg-[#111] p-2 rounded text-xs font-mono text-gray-300 overflow-x-auto">
                       {ex.code}
                     </pre>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Further Reading */}
        {activeTopic.furtherReading && activeTopic.furtherReading.length > 0 && (
          <div className="mb-8 border-t border-[#333] pt-6">
            <h3 className="text-lg font-semibold text-gray-200 mb-4">Further Reading & Resources</h3>
            <ul className="space-y-3">
              {activeTopic.furtherReading.map((link, idx) => (
                <li key={idx}>
                  <a 
                    href={link.url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-blue-400 hover:text-blue-300 hover:underline transition-colors group"
                  >
                    <span className="group-hover:scale-110 transition-transform">🔗</span> 
                    <span>{link.title}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

export default CourseView;