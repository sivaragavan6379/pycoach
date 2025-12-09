import React, { useState, useEffect, useRef } from 'react';
import Editor, { OnMount } from "@monaco-editor/react";
import Terminal from './components/Terminal';
import AIAssistant from './components/AIAssistant';
import CourseView from './components/CourseView';
import VisualizerControls from './components/VisualizerControls';
import { runPythonCode, initPyodide, runPythonTrace } from './services/pyodideService';
import { INITIAL_FILES } from './constants';
import { FileNode, TerminalLog, LayoutPanel, TraceStep } from './types';
import { PlayIcon, FileIcon, BotIcon, CourseIcon, EyeIcon } from './components/Icons';

function App() {
  const [activePanel, setActivePanel] = useState<LayoutPanel>(LayoutPanel.EXPLORER);
  const [files, setFiles] = useState<FileNode[]>(INITIAL_FILES);
  const [activeFileId, setActiveFileId] = useState<string>('main_py');
  const [logs, setLogs] = useState<TerminalLog[]>([]);
  const [currentTopicId, setCurrentTopicId] = useState<string | null>('intro');
  
  // Visualizer State
  const [isVisualizing, setIsVisualizing] = useState(false);
  const [traceSteps, setTraceSteps] = useState<TraceStep[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  const editorRef = useRef<any>(null);
  const monacoRef = useRef<any>(null);
  const decorationsCollection = useRef<any>(null);

  // Initialize Pyodide on mount
  useEffect(() => {
    initPyodide();
  }, []);

  // Update decorations when step changes
  useEffect(() => {
    if (isVisualizing && editorRef.current && monacoRef.current && traceSteps.length > 0) {
      const step = traceSteps[currentStepIndex];
      const lineNo = step.line;

      const newDecorations = [
        {
          range: new monacoRef.current.Range(lineNo, 1, lineNo, 1),
          options: {
            isWholeLine: true,
            className: 'bg-blue-900/30 border-l-2 border-blue-500', // Highlight style
            glyphMarginClassName: 'bg-blue-500 w-2 h-2 rounded-full ml-1', // Gutter dot
          }
        }
      ];

      if (decorationsCollection.current) {
        decorationsCollection.current.clear();
        decorationsCollection.current.set(newDecorations);
      } else {
        decorationsCollection.current = editorRef.current.createDecorationsCollection(newDecorations);
      }
      
      // Reveal line
      editorRef.current.revealLineInCenter(lineNo);
    }
  }, [currentStepIndex, isVisualizing, traceSteps]);

  // Cleanup decorations on exit
  useEffect(() => {
    if (!isVisualizing && decorationsCollection.current) {
      decorationsCollection.current.clear();
    }
  }, [isVisualizing]);


  // Helper to find file by ID (recursively if needed, but simple structure here)
  const findFile = (nodes: FileNode[], id: string): FileNode | null => {
    for (const node of nodes) {
      if (node.id === id) return node;
      if (node.children) {
        const found = findFile(node.children, id);
        if (found) return found;
      }
    }
    return null;
  };

  const activeFile = findFile(files, activeFileId);

  const handleEditorMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
  };

  const handleFileChange = (value: string | undefined) => {
    if (!value) return;
    const updateFiles = (nodes: FileNode[]): FileNode[] => {
      return nodes.map(node => {
        if (node.id === activeFileId) return { ...node, content: value };
        if (node.children) return { ...node, children: updateFiles(node.children) };
        return node;
      });
    };
    setFiles(updateFiles(files));
  };

  const handleRunCode = async () => {
    if (!activeFile) return;
    // Ensure we exit visualizer mode if running normally
    setIsVisualizing(false);
    
    setLogs(prev => [...prev, { type: 'system', content: '--- Executing ---', timestamp: Date.now() }]);
    await runPythonCode(activeFile.content, (log) => {
      setLogs(prev => [...prev, log]);
    });
  };

  const handleVisualize = async () => {
    if (!activeFile) return;
    setLogs(prev => [...prev, { type: 'system', content: '--- Generating Trace ---', timestamp: Date.now() }]);
    
    const steps = await runPythonTrace(activeFile.content);
    if (steps.length > 0) {
      setTraceSteps(steps);
      setCurrentStepIndex(0);
      setIsVisualizing(true);
      setLogs(prev => [...prev, { type: 'system', content: 'Visualization Ready. Use controls below.', timestamp: Date.now() }]);
    } else {
      setLogs(prev => [...prev, { type: 'stderr', content: 'No trace data generated. Check for syntax errors.', timestamp: Date.now() }]);
    }
  };

  const handleLoadExample = (code: string) => {
    // Create a new scratch file
    const newId = `scratch_${Date.now()}`;
    const newFile: FileNode = {
      id: newId,
      name: 'example.py',
      content: code,
      language: 'python',
      isFolder: false
    };
    
    const root = files[0];
    const newRoot = { ...root, children: [...(root.children || []), newFile] };
    setFiles([newRoot]);
    setActiveFileId(newId);
    setActivePanel(LayoutPanel.EXPLORER);
    setIsVisualizing(false);
  };

  return (
    <div className="flex h-screen w-screen bg-[#1e1e1e] text-gray-300 font-sans overflow-hidden">
      
      {/* Activity Bar (Leftmost Slim) */}
      <div className="w-12 bg-[#333333] flex flex-col items-center py-4 space-y-6 border-r border-[#1e1e1e]">
        <button 
          onClick={() => setActivePanel(LayoutPanel.EXPLORER)}
          className={`p-2 rounded ${activePanel === LayoutPanel.EXPLORER ? 'text-white border-l-2 border-white' : 'text-gray-500 hover:text-white'}`}
          title="Explorer"
        >
          <FileIcon />
        </button>
        <button 
          onClick={() => setActivePanel(LayoutPanel.COURSE)}
          className={`p-2 rounded ${activePanel === LayoutPanel.COURSE ? 'text-white border-l-2 border-white' : 'text-gray-500 hover:text-white'}`}
          title="Python Course"
        >
          <CourseIcon />
        </button>
        <div className="flex-1" />
        <div className="mb-4">
          <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-xs text-white font-bold">
            PY
          </div>
        </div>
      </div>

      {/* Side Panel (Contextual) */}
      {activePanel !== LayoutPanel.AI && activePanel !== LayoutPanel.COURSE && (
        <div className="w-60 bg-[#252526] border-r border-[#1e1e1e] flex flex-col">
          <div className="p-3 text-xs font-bold uppercase tracking-wider text-gray-500">Explorer</div>
          <div className="flex-1 overflow-y-auto">
             {files.map(node => (
               <div key={node.id}>
                  <div className="px-4 py-1 text-sm font-bold text-gray-400 flex items-center gap-1">
                    <span className="text-[10px]">▼</span> {node.name}
                  </div>
                  <div className="ml-2">
                    {node.children?.map(child => (
                      <div 
                        key={child.id} 
                        onClick={() => setActiveFileId(child.id)}
                        className={`px-6 py-1 text-sm cursor-pointer flex items-center gap-2 hover:bg-[#2a2d2e] ${activeFileId === child.id ? 'bg-[#37373d] text-white' : 'text-gray-400'}`}
                      >
                         <span className="text-blue-400">py</span> {child.name}
                      </div>
                    ))}
                  </div>
               </div>
             ))}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {activePanel === LayoutPanel.COURSE ? (
          <CourseView 
            activeTopicId={currentTopicId} 
            onSelectTopic={setCurrentTopicId} 
            onLoadExample={handleLoadExample} 
          />
        ) : (
          /* Editor Layout */
          <>
            {/* Tab Bar */}
            <div className="h-9 bg-[#1e1e1e] flex items-center border-b border-[#333] overflow-x-auto no-scrollbar">
              {files[0].children?.map(file => (
                <div 
                  key={file.id}
                  onClick={() => setActiveFileId(file.id)}
                  className={`h-full px-4 flex items-center text-sm cursor-pointer border-r border-[#333] min-w-[100px] ${
                    activeFileId === file.id ? 'bg-[#1e1e1e] text-white border-t-2 border-t-blue-500' : 'bg-[#2d2d2d] text-gray-500 hover:bg-[#2a2d2e]'
                  }`}
                >
                  <span className="mr-2 text-blue-400">PY</span> {file.name}
                </div>
              ))}
            </div>

            {/* Toolbar */}
            <div className="h-10 bg-[#1e1e1e] border-b border-[#333] flex items-center justify-end px-4 gap-2">
               <button 
                onClick={handleVisualize}
                disabled={isVisualizing}
                className={`flex items-center gap-2 px-3 py-1 text-xs rounded transition-colors ${isVisualizing ? 'bg-blue-900/50 text-blue-300' : 'bg-blue-700 hover:bg-blue-600 text-white'}`}
              >
                <EyeIcon /> {isVisualizing ? 'Visualizing...' : 'Visualize Flow'}
              </button>
              <button 
                onClick={handleRunCode}
                className="flex items-center gap-2 px-3 py-1 bg-green-700 hover:bg-green-600 text-white text-xs rounded transition-colors"
              >
                <PlayIcon /> Run Code
              </button>
            </div>

            {/* Editor Area */}
            <div className="flex-1 relative">
              <Editor
                height="100%"
                theme="vs-dark"
                path={activeFile?.name}
                defaultLanguage="python"
                value={activeFile?.content || ''}
                onChange={handleFileChange}
                onMount={handleEditorMount}
                options={{
                  fontSize: 14,
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                  padding: { top: 16 },
                  readOnly: isVisualizing // Read-only when visualizing
                }}
              />
            </div>

            {/* Bottom Panel: Visualizer OR Terminal */}
            <div className="h-48 flex flex-col">
              {isVisualizing ? (
                <VisualizerControls 
                  steps={traceSteps}
                  currentStepIndex={currentStepIndex}
                  onStepChange={setCurrentStepIndex}
                  onExit={() => setIsVisualizing(false)}
                />
              ) : (
                <Terminal logs={logs} />
              )}
            </div>
          </>
        )}
      </div>

      {/* Right AI Panel */}
      <div className="w-80 bg-[#1e1e1e] border-l border-[#333] flex flex-col">
        <AIAssistant 
          currentCode={activeFile?.content || ''} 
          onRunCode={handleRunCode} 
          onPanelChange={setActivePanel}
        />
      </div>

    </div>
  );
}

export default App;