export interface FileNode {
  id: string;
  name: string;
  content: string;
  language: string;
  isFolder: boolean;
  children?: FileNode[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  isThinking?: boolean;
  groundingUrls?: Array<{ uri: string; title: string }>;
}

export enum LayoutPanel {
  EXPLORER = 'EXPLORER',
  SEARCH = 'SEARCH',
  COURSE = 'COURSE',
  AI = 'AI',
}

export interface CourseTopic {
  id: string;
  title: string;
  description: string;
  content: string;
  exampleCode: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  isCompleted: boolean;
  additionalExamples?: { title: string; code: string; description: string }[];
  furtherReading?: { title: string; url: string }[];
}

export interface TerminalLog {
  type: 'stdout' | 'stderr' | 'system';
  content: string;
  timestamp: number;
}

export interface TraceStep {
  line: number;
  locals: Record<string, string>;
  event: string;
}

// Global declaration for Pyodide which is loaded via CDN script
declare global {
  interface Window {
    loadPyodide: (config: { indexURL: string }) => Promise<any>;
    pyodideInstance: any;
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}