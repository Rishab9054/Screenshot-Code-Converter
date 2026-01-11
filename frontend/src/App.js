import React, { useState, useRef } from 'react';
import { Upload, Code, Download, History, Sparkles, RefreshCw, Eye } from 'lucide-react';

export default function ScreenshotToCodeApp() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [generatedCode, setGeneratedCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [framework, setFramework] = useState('react');
  const [showPreview, setShowPreview] = useState(false);
  const [conversionHistory, setConversionHistory] = useState([]);
  const [activeTab, setActiveTab] = useState('upload');
  const [refinementPrompt, setRefinementPrompt] = useState('');
  const [currentConversionId, setCurrentConversionId] = useState(null);
  
  const fileInputRef = useRef(null);
  const API_URL = 'http://localhost:3000';

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file && file.type.startsWith('image/')) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setGeneratedCode('');
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setGeneratedCode('');
    }
  };

  const handlePaste = (e) => {
    const items = e.clipboardData.items;
    for (let item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        setSelectedFile(file);
        setPreviewUrl(URL.createObjectURL(file));
        setGeneratedCode('');
      }
    }
  };

  const convertToCode = async () => {
    if (!selectedFile) return;

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('screenshot', selectedFile);
      formData.append('framework', framework);

      const response = await fetch(`${API_URL}/api/convert`, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      if (data.success) {
        setGeneratedCode(data.code);
        setCurrentConversionId(data.conversionId);
        loadHistory();
      } else {
        alert('Conversion failed: ' + data.error);
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Failed to convert screenshot. Make sure backend is running on ' + API_URL);
    } finally {
      setLoading(false);
    }
  };

  const refineCode = async () => {
    if (!currentConversionId || !refinementPrompt) return;

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/refine`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversionId: currentConversionId,
          refinementPrompt
        }),
      });

      const data = await response.json();
      if (data.success) {
        setGeneratedCode(data.code);
        setRefinementPrompt('');
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Failed to refine code');
    } finally {
      setLoading(false);
    }
  };

  const loadHistory = async () => {
    try {
      const response = await fetch(`${API_URL}/api/history`);
      const data = await response.json();
      if (data.success) {
        setConversionHistory(data.history);
      }
    } catch (error) {
      console.error('Error loading history:', error);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generatedCode);
    alert('Code copied to clipboard!');
  };

  const downloadCode = () => {
    const extensions = { react: 'jsx', vue: 'vue', html: 'html', svelte: 'svelte' };
    const blob = new Blob([generatedCode], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `component.${extensions[framework]}`;
    a.click();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white">
      {/* Header */}
      <header className="border-b border-white/10 backdrop-blur-sm bg-white/5">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Sparkles className="w-8 h-8 text-purple-400" />
              <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                Screenshot to Code
              </h1>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setActiveTab('upload')}
                className={`px-4 py-2 rounded-lg transition ${
                  activeTab === 'upload' ? 'bg-purple-600' : 'bg-white/10 hover:bg-white/20'
                }`}
              >
                <Upload className="w-4 h-4 inline mr-2" />
                Convert
              </button>
              <button
                onClick={() => { setActiveTab('history'); loadHistory(); }}
                className={`px-4 py-2 rounded-lg transition ${
                  activeTab === 'history' ? 'bg-purple-600' : 'bg-white/10 hover:bg-white/20'
                }`}
              >
                <History className="w-4 h-4 inline mr-2" />
                History
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {activeTab === 'upload' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Panel - Upload */}
            <div className="space-y-6">
              <div className="bg-white/5 backdrop-blur-md rounded-2xl p-6 border border-white/10">
                <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <Upload className="w-5 h-5" />
                  Upload Screenshot
                </h2>
                
                {/* Framework Selection */}
                <div className="mb-4">
                  <label className="block text-sm text-gray-300 mb-2">Target Framework</label>
                  <div className="grid grid-cols-4 gap-2">
                    {['react', 'vue', 'html', 'svelte'].map((fw) => (
                      <button
                        key={fw}
                        onClick={() => setFramework(fw)}
                        className={`px-3 py-2 rounded-lg capitalize transition ${
                          framework === fw
                            ? 'bg-purple-600 text-white'
                            : 'bg-white/10 hover:bg-white/20'
                        }`}
                      >
                        {fw}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Upload Area */}
                <div
                  onDrop={handleDrop}
                  onDragOver={(e) => e.preventDefault()}
                  onPaste={handlePaste}
                  className="border-2 border-dashed border-white/20 rounded-xl p-8 text-center hover:border-purple-400 transition cursor-pointer"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                  <p className="text-gray-300 mb-2">
                    Click to upload, drag & drop, or paste (Ctrl+V)
                  </p>
                  <p className="text-sm text-gray-500">PNG, JPG up to 10MB</p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                </div>

                {/* Preview */}
                {previewUrl && (
                  <div className="mt-4">
                    <img
                      src={previewUrl}
                      alt="Preview"
                      className="w-full rounded-lg border border-white/10"
                    />
                    <button
                      onClick={convertToCode}
                      disabled={loading}
                      className="w-full mt-4 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:opacity-50 disabled:cursor-not-allowed py-3 rounded-lg font-semibold transition flex items-center justify-center gap-2"
                    >
                      {loading ? (
                        <>
                          <RefreshCw className="w-5 h-5 animate-spin" />
                          Converting...
                        </>
                      ) : (
                        <>
                          <Code className="w-5 h-5" />
                          Generate Code
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Right Panel - Generated Code */}
            <div className="space-y-6">
              <div className="bg-white/5 backdrop-blur-md rounded-2xl p-6 border border-white/10 min-h-[600px] flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold flex items-center gap-2">
                    <Code className="w-5 h-5" />
                    Generated Code
                  </h2>
                  {generatedCode && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => setShowPreview(!showPreview)}
                        className="px-3 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition text-sm"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={copyToClipboard}
                        className="px-3 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition text-sm"
                      >
                        Copy
                      </button>
                      <button
                        onClick={downloadCode}
                        className="px-3 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition text-sm"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {generatedCode ? (
                  showPreview ? (
                    <iframe
                      srcDoc={`<!DOCTYPE html>
                        <html>
                          <head>
                            <script src="https://cdn.tailwindcss.com"></script>
                          </head>
                          <body>
                            <div id="root"></div>
                            <script type="module">
                              ${generatedCode}
                            </script>
                          </body>
                        </html>`}
                      className="w-full flex-1 bg-white rounded-lg"
                    />
                  ) : (
                    <pre className="flex-1 bg-slate-950 p-4 rounded-lg overflow-auto text-sm">
                      <code className="text-green-400">{generatedCode}</code>
                    </pre>
                  )
                ) : (
                  <div className="flex-1 flex items-center justify-center text-gray-500">
                    <div className="text-center">
                      <Code className="w-16 h-16 mx-auto mb-4 opacity-20" />
                      <p>Your generated code will appear here</p>
                    </div>
                  </div>
                )}

                {/* Refinement Section */}
                {generatedCode && (
                  <div className="mt-4 pt-4 border-t border-white/10">
                    <label className="block text-sm text-gray-300 mb-2">Refine Code</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={refinementPrompt}
                        onChange={(e) => setRefinementPrompt(e.target.value)}
                        placeholder="e.g., Make it darker, add animations..."
                        className="flex-1 bg-white/10 border border-white/20 rounded-lg px-4 py-2 focus:outline-none focus:border-purple-500"
                      />
                      <button
                        onClick={refineCode}
                        disabled={loading || !refinementPrompt}
                        className="px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 rounded-lg transition"
                      >
                        Refine
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          // History Tab
          <div className="bg-white/5 backdrop-blur-md rounded-2xl p-6 border border-white/10">
            <h2 className="text-xl font-semibold mb-4">Conversion History</h2>
            {conversionHistory.length === 0 ? (
              <p className="text-gray-400 text-center py-8">No conversions yet</p>
            ) : (
              <div className="space-y-4">
                {conversionHistory.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white/5 p-4 rounded-lg border border-white/10 hover:bg-white/10 transition"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-sm text-gray-400">
                        {new Date(item.timestamp).toLocaleString()}
                      </span>
                      <span className="px-2 py-1 bg-purple-600/30 rounded text-xs capitalize">
                        {item.framework}
                      </span>
                    </div>
                    <pre className="text-xs text-gray-300 overflow-hidden">
                      {item.code.substring(0, 200)}...
                    </pre>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 mt-12">
        <div className="max-w-7xl mx-auto px-6 py-4 text-center text-gray-400 text-sm">
          <p>Built for DevOps deployment • Ready for Docker & Kubernetes</p>
        </div>
      </footer>
    </div>
  );
}