/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useCallback } from 'react';
import { 
  Upload, 
  User, 
  Shirt, 
  Sparkles, 
  Download, 
  RefreshCw, 
  CheckCircle2,
  AlertCircle,
  Camera,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Types
interface DropZoneProps {
  id: string;
  label: string;
  icon: React.ReactNode;
  image: string | null;
  onUpload: (file: File) => void;
  isLoading: boolean;
}

const DropZone: React.FC<DropZoneProps> = ({ label, icon, image, onUpload, isLoading, id }) => {
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onUpload(e.target.files[0]);
    }
  };

  return (
    <div className="relative group">
      <input
        id={id}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
        disabled={isLoading}
      />
      <label
        htmlFor={id}
        className={`flex flex-col items-center justify-center w-full aspect-[3/4] rounded-2xl cursor-pointer transition-all duration-500 overflow-hidden
          ${image ? 'studio-border' : 'border-2 border-dashed border-white/20 bg-white/5 hover:bg-white/10 hover:border-white/40'}
          ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        {image ? (
          <img 
            src={image} 
            alt={label} 
            className="w-full h-full object-cover" 
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="flex flex-col items-center p-6 text-center">
            <div className="w-16 h-16 mb-4 flex items-center justify-center rounded-full bg-white/10 group-hover:scale-110 transition-transform duration-500">
              {icon}
            </div>
            <p className="font-medium text-white/80">{label}</p>
            <p className="text-xs text-white/40 mt-2">JPEG, PNG up to 10MB</p>
          </div>
        )}
        
        {image && !isLoading && (
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
            <RefreshCw className="w-8 h-8 text-white" />
          </div>
        )}
      </label>
    </div>
  );
};

export default function App() {
  const [personImage, setPersonImage] = useState<string | null>(null);
  const [personFile, setPersonFile] = useState<File | null>(null);
  const [garmentImage, setGarmentImage] = useState<string | null>(null);
  const [garmentFile, setGarmentFile] = useState<File | null>(null);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string>("");

  const handlePersonUpload = useCallback((file: File) => {
    setPersonFile(file);
    const reader = new FileReader();
    reader.onload = (e) => setPersonImage(e.target?.result as string);
    reader.readAsDataURL(file);
    setError(null);
  }, []);

  const handleGarmentUpload = useCallback((file: File) => {
    setGarmentFile(file);
    const reader = new FileReader();
    reader.onload = (e) => setGarmentImage(e.target?.result as string);
    reader.readAsDataURL(file);
    setError(null);
  }, []);

  const runTryOn = async () => {
    if (!personFile || !garmentFile) return;

    setIsProcessing(true);
    setError(null);
    setResultImage(null);
    setProgress("Initiating server-side inference...");

    try {
      const formData = new FormData();
      formData.append('person', personFile);
      formData.append('garment', garmentFile);

      const response = await fetch('/api/try-on', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to process images.");
      }

      const data = await response.json();
      
      if (data.result) {
        // Result is usually an image object with a URL
        const output = data.result;
        setResultImage(typeof output === 'string' ? output : (output as any).url);
        setProgress("Transformation complete.");
      } else {
        throw new Error("Invalid response from server.");
      }
    } catch (err: any) {
      console.error("Try-on error:", err);
      setError(err.message || "An unexpected error occurred during processing.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col p-4 md:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <header className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-6xl font-serif text-white mb-2"
          >
            Kolors <span className="italic opacity-50 font-light">Studio</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-studio-muted flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4" /> Professional Virtual Try-On Experience
          </motion.p>
        </div>
        
        <div className="flex gap-4">
          <button className="p-3 rounded-full studio-border hover:bg-white/10 transition-colors">
            <Info className="w-5 h-5" />
          </button>
          <button className="p-3 rounded-full studio-border hover:bg-white/10 transition-colors">
            <Camera className="w-5 h-5" />
          </button>
        </div>
      </header>

      <main className="flex-grow grid lg:grid-cols-[1fr_400px] gap-8">
        {/* Workspace */}
        <div className="space-y-8">
          <div className="grid sm:grid-cols-2 gap-6">
            <section className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium uppercase tracking-widest text-studio-muted mb-4">
                <User className="w-4 h-4" /> 01. Source Person
              </div>
              <DropZone 
                id="person-upload"
                label="Upload Portrait" 
                icon={<User className="w-8 h-8 text-white/20" />}
                image={personImage}
                onUpload={handlePersonUpload}
                isLoading={isProcessing}
              />
            </section>

            <section className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium uppercase tracking-widest text-studio-muted mb-4">
                <Shirt className="w-4 h-4" /> 02. Garment Selection
              </div>
              <DropZone 
                id="garment-upload"
                label="Upload Garment" 
                icon={<Shirt className="w-8 h-8 text-white/20" />}
                image={garmentImage}
                onUpload={handleGarmentUpload}
                isLoading={isProcessing}
              />
            </section>
          </div>

          {/* Action Area */}
          <div className="flex flex-col items-center justify-center pt-8 border-t border-white/5">
            <button
              onClick={runTryOn}
              disabled={!personImage || !garmentImage || isProcessing}
              className={`
                px-12 py-5 rounded-full font-medium text-lg flex items-center gap-3 transition-all duration-500
                ${(!personImage || !garmentImage || isProcessing) 
                  ? 'bg-white/5 text-white/20 cursor-not-allowed studio-border' 
                  : 'bg-white text-black hover:scale-105 active:scale-95 shadow-[0_0_40px_rgba(255,255,255,0.2)]'}
              `}
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-6 h-6 animate-spin" />
                  Processing Studio...
                </>
              ) : (
                <>
                  <Sparkles className="w-6 h-6" />
                  Render Transformation
                </>
              )}
            </button>
            
            <AnimatePresence>
              {(isProcessing || progress) && (
                <motion.p 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-4 text-studio-muted text-sm"
                >
                  {progress}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Output Area */}
        <aside className="relative flex flex-col gap-6">
          <div className="flex items-center gap-2 text-sm font-medium uppercase tracking-widest text-studio-muted">
            <Sparkles className="w-4 h-4" /> Result Output
          </div>
          
          <div className="flex-grow studio-border rounded-3xl bg-white/5 relative overflow-hidden flex items-center justify-center aspect-[3/4] lg:aspect-auto">
            {resultImage ? (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full h-full p-4"
              >
                <img 
                  src={resultImage} 
                  alt="Result" 
                  className="w-full h-full object-contain rounded-2xl shadow-2xl" 
                  referrerPolicy="no-referrer"
                />
                <button 
                  onClick={() => window.open(resultImage, '_blank')}
                  className="absolute bottom-8 right-8 p-4 rounded-full bg-white text-black shadow-xl hover:scale-110 transition-transform"
                >
                  <Download className="w-6 h-6" />
                </button>
              </motion.div>
            ) : (
              <div className="flex flex-col items-center text-center p-8 opacity-20">
                <Sparkles className="w-16 h-16 mb-4" />
                <p>Waiting for generation...</p>
              </div>
            )}

            {isProcessing && (
              <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center p-12 text-center">
                 <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden mb-4">
                    <motion.div 
                      className="h-full bg-white"
                      animate={{ x: ['-100%', '100%'] }}
                      transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                    />
                 </div>
                 <p className="text-sm font-medium">Synthesizing High-Detail Garment Textures</p>
                 <p className="text-xs text-white/40 mt-2 tracking-wider uppercase">GPU Accelerated Inference</p>
              </div>
            )}
          </div>

          <AnimatePresence>
            {error && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex gap-3"
              >
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <p>{error}</p>
              </motion.div>
            )}
          </AnimatePresence>
          
          <div className="p-6 rounded-3xl bg-white/5 studio-border space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-tighter text-white">
              <CheckCircle2 className="w-4 h-4 text-green-500" /> Model Integrity
            </div>
            <p className="text-xs text-studio-muted leading-relaxed">
              Utilizing Kolors-Virtual-Try-On v1. Maintains skin texture and facial identity while precisely wrapping fabric geometry relative to person pose.
            </p>
          </div>
        </aside>
      </main>

      <footer className="mt-16 pt-8 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-4 text-studio-muted text-xs uppercase tracking-widest">
        <p>© 2026 Kolors AI Studio</p>
        <div className="flex gap-8">
          <a href="#" className="hover:text-white transition-colors">Privacy</a>
          <a href="#" className="hover:text-white transition-colors">Terms</a>
          <a href="#" className="hover:text-white transition-colors">API Status</a>
        </div>
      </footer>
    </div>
  );
}
