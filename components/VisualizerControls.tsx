import React from 'react';
import { ArrowLeftIcon, ArrowRightIcon, RefreshIcon, StopIcon } from './Icons';
import { TraceStep } from '../types';

interface VisualizerControlsProps {
  steps: TraceStep[];
  currentStepIndex: number;
  onStepChange: (index: number) => void;
  onExit: () => void;
}

const VisualizerControls: React.FC<VisualizerControlsProps> = ({ 
  steps, 
  currentStepIndex, 
  onStepChange,
  onExit
}) => {
  const currentStep = steps[currentStepIndex];
  const canGoBack = currentStepIndex > 0;
  const canGoForward = currentStepIndex < steps.length - 1;

  // Calculate progress percentage
  const progress = steps.length > 1 ? (currentStepIndex / (steps.length - 1)) * 100 : 0;

  return (
    <div className="h-full bg-[#1e1e1e] flex flex-col font-sans border-t border-[#333]">
      {/* Header */}
      <div className="px-4 py-2 bg-[#252526] border-b border-[#333] flex justify-between items-center">
        <div className="text-xs uppercase text-blue-400 font-bold tracking-wider flex items-center gap-2">
          <span>Flow Visualizer</span>
          <span className="text-gray-500 font-normal">Step {currentStepIndex + 1} of {steps.length}</span>
        </div>
        <button 
          onClick={onExit}
          className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1"
        >
          <StopIcon /> Exit Visualizer
        </button>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Variable Explorer */}
        <div className="flex-1 p-4 overflow-auto">
          <h3 className="text-xs font-bold text-gray-400 uppercase mb-3">Variables</h3>
          {currentStep && currentStep.locals && Object.keys(currentStep.locals).length > 0 ? (
            <div className="bg-[#111] border border-[#333] rounded overflow-hidden">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#2d2d2d] text-gray-400 text-xs uppercase">
                  <tr>
                    <th className="px-3 py-2 font-medium">Name</th>
                    <th className="px-3 py-2 font-medium">Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#333]">
                  {Object.entries(currentStep.locals).map(([key, value]) => (
                    <tr key={key} className="hover:bg-[#222]">
                      <td className="px-3 py-2 font-mono text-blue-300">{key}</td>
                      <td className="px-3 py-2 font-mono text-green-300 whitespace-pre-wrap">{value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-gray-500 text-sm italic">No local variables in this scope.</div>
          )}
          
          {currentStep?.locals?.error && (
             <div className="mt-4 p-3 bg-red-900/20 border border-red-800 text-red-300 text-sm rounded">
               Runtime Error: {currentStep.locals.error}
             </div>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="p-3 bg-[#252526] border-t border-[#333] flex items-center gap-4">
        <button
          onClick={() => onStepChange(0)}
          disabled={!canGoBack}
          className="p-1.5 rounded bg-[#333] hover:bg-[#444] text-gray-300 disabled:opacity-30 disabled:cursor-not-allowed"
          title="Restart"
        >
          <RefreshIcon />
        </button>
        
        <div className="flex items-center gap-2 flex-1">
          <button
            onClick={() => onStepChange(currentStepIndex - 1)}
            disabled={!canGoBack}
            className="flex items-center gap-1 px-3 py-1.5 rounded bg-blue-700 hover:bg-blue-600 text-white disabled:opacity-50 disabled:bg-[#333] text-sm font-medium transition-colors"
          >
            <ArrowLeftIcon /> Prev
          </button>
          
          <div className="flex-1 h-1.5 bg-[#111] rounded-full overflow-hidden mx-2">
            <div 
              className="h-full bg-blue-500 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>

          <button
            onClick={() => onStepChange(currentStepIndex + 1)}
            disabled={!canGoForward}
            className="flex items-center gap-1 px-3 py-1.5 rounded bg-blue-700 hover:bg-blue-600 text-white disabled:opacity-50 disabled:bg-[#333] text-sm font-medium transition-colors"
          >
            Next <ArrowRightIcon />
          </button>
        </div>
      </div>
    </div>
  );
};

export default VisualizerControls;