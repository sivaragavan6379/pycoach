import { TerminalLog, TraceStep } from "../types";

let pyodideInstance: any = null;
let isInitializing = false;

export const initPyodide = async () => {
  if (pyodideInstance || isInitializing) return;
  
  isInitializing = true;
  try {
    if (window.loadPyodide) {
      pyodideInstance = await window.loadPyodide({
        indexURL: "https://cdn.jsdelivr.net/pyodide/v0.25.1/full/"
      });
      console.log("Pyodide Ready");
    } else {
      console.error("Pyodide script not loaded");
    }
  } catch (err) {
    console.error("Failed to load Pyodide", err);
  } finally {
    isInitializing = false;
  }
};

export const runPythonCode = async (
  code: string,
  onOutput: (log: TerminalLog) => void
) => {
  if (!pyodideInstance) {
    onOutput({ type: 'system', content: 'Python engine is initializing, please wait...', timestamp: Date.now() });
    await initPyodide();
  }

  if (!pyodideInstance) {
     onOutput({ type: 'stderr', content: 'Failed to initialize Python engine.', timestamp: Date.now() });
     return;
  }

  // Redirect stdout and stderr
  try {
    // Reset output buffers
    pyodideInstance.setStdout({ batched: (msg: string) => onOutput({ type: 'stdout', content: msg, timestamp: Date.now() }) });
    pyodideInstance.setStderr({ batched: (msg: string) => onOutput({ type: 'stderr', content: msg, timestamp: Date.now() }) });

    onOutput({ type: 'system', content: 'Running...', timestamp: Date.now() });
    
    await pyodideInstance.runPythonAsync(code);
    
    onOutput({ type: 'system', content: 'Done.', timestamp: Date.now() });
  } catch (error: any) {
    onOutput({ type: 'stderr', content: error.toString(), timestamp: Date.now() });
  }
};

export const runPythonTrace = async (code: string): Promise<TraceStep[]> => {
  if (!pyodideInstance) {
    await initPyodide();
  }
  
  if (!pyodideInstance) return [];

  // Python script to trace execution
  const traceScript = `
import sys
import json

trace_output = []

def trace_func(frame, event, arg):
    if event == 'line':
        # In Pyodide exec(), filename is usually '<exec>' or '<string>'
        if frame.f_code.co_filename == '<exec>' or frame.f_code.co_filename == '<string>':
            l = {}
            for k, v in frame.f_locals.items():
                if k.startswith('__'): continue
                try:
                    l[k] = str(v)
                except:
                    l[k] = "<complex>"
            trace_output.append({"line": frame.f_lineno, "locals": l, "event": event})
    return trace_func

sys.settrace(trace_func)
try:
    exec(${JSON.stringify(code)})
except Exception as e:
    trace_output.append({"line": -1, "locals": {"error": str(e)}, "event": "exception"})
finally:
    sys.settrace(None)

import js
# Return valid JSON string
json.dumps(trace_output)
`;

  try {
    const result = await pyodideInstance.runPythonAsync(traceScript);
    return JSON.parse(result);
  } catch (error) {
    console.error("Trace failed", error);
    return [];
  }
};