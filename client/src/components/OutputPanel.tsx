

interface OutputPanelProps {
  output: string;
  isError: boolean;
}

export default function OutputPanel({ output, isError }: OutputPanelProps) {
  return (
    <div className="output-panel">
      <div className="output-header">
        <span>Terminal Output</span>
      </div>
      <div className={`output-content ${isError ? 'output-error' : ''}`}>
        {output || 'Ready to run...'}
      </div>
    </div>
  );
}
