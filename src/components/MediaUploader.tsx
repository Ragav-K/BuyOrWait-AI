import React, { useState, useRef } from 'react';
import { UploadCloud, Image as ImageIcon, Loader2, Sparkles, X } from 'lucide-react';

interface MediaUploaderProps {
  onMediaExtracted: (data: {
    requestedItem?: string;
    itemCost?: number;
    category?: string;
    notesOrContext?: string;
  }) => void;
}

export const MediaUploader: React.FC<MediaUploaderProps> = ({ onMediaExtracted }) => {
  const [preview, setPreview] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [extractedSummary, setExtractedSummary] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please upload an image file (PNG, JPG, WEBP)');
      return;
    }

    setErrorMsg(null);
    setMimeType(file.type);

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setPreview(result);
      analyzeImage(result, file.type);
    };
    reader.readAsDataURL(file);
  };

  const analyzeImage = async (base64Data: string, type: string) => {
    setIsAnalyzing(true);
    setErrorMsg(null);
    try {
      const response = await fetch('/api/extract-media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64Data,
          mimeType: type,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to analyze image');
      }

      const data = await response.json();
      setExtractedSummary(
        `Parsed: ${data.requestedItem || 'Item'} for $${data.itemCost || 0} (${data.category || 'General'})`
      );

      onMediaExtracted({
        requestedItem: data.requestedItem,
        itemCost: typeof data.itemCost === 'number' ? data.itemCost : parseFloat(data.itemCost) || undefined,
        category: data.category,
        notesOrContext: data.notesOrContext || data.detectedText,
      });
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Error processing image');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleClear = () => {
    setPreview(null);
    setExtractedSummary(null);
    setErrorMsg(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-800/50 p-3.5">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-900 dark:text-stone-100">
          <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
          <span>Multimodal OCR: Scan Receipt, Quote, or Chat Screenshot</span>
        </div>
        {preview && (
          <button
            type="button"
            onClick={handleClear}
            className="text-stone-700 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 p-0.5"
            title="Remove image"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {!preview ? (
        <div
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files[0];
            if (file && file.type.startsWith('image/')) {
              const reader = new FileReader();
              setMimeType(file.type);
              reader.onload = () => {
                const res = reader.result as string;
                setPreview(res);
                analyzeImage(res, file.type);
              };
              reader.readAsDataURL(file);
            }
          }}
          className="border-2 border-dashed border-stone-200 dark:border-stone-700 hover:border-indigo-300 dark:hover:border-indigo-500 rounded-lg p-3 text-center cursor-pointer transition-colors bg-white dark:bg-stone-900 group"
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/*"
            className="hidden"
          />
          <div className="flex flex-col items-center gap-1">
            <UploadCloud className="w-5 h-5 text-stone-700 dark:text-stone-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors" />
            <p className="text-xs font-medium text-stone-900 dark:text-stone-100">
              Click or drag & drop receipt / quote image
            </p>
            <p className="text-[11px] text-stone-700 dark:text-stone-400">
              Gemini Vision extracts item name, price, merchant & financing notes
            </p>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 bg-white dark:bg-stone-900 p-2.5 rounded-lg border border-stone-200 dark:border-stone-700">
          <img
            src={preview}
            alt="Uploaded media preview"
            referrerPolicy="no-referrer"
            className="w-14 h-14 object-cover rounded-md border border-stone-200 dark:border-stone-700"
          />
          <div className="flex-1 min-w-0">
            {isAnalyzing ? (
              <div className="flex items-center gap-2 text-xs text-indigo-600 dark:text-indigo-400 font-medium">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Extracting financial parameters via Gemini Vision...</span>
              </div>
            ) : extractedSummary ? (
              <div>
                <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  {extractedSummary}
                </p>
                <p className="text-[11px] text-stone-700 dark:text-stone-400 truncate">
                  Inputs automatically updated in purchase request.
                </p>
              </div>
            ) : (
              <p className="text-xs text-stone-700 dark:text-stone-400">Document attached</p>
            )}
            {errorMsg && (
              <p className="text-xs text-rose-600 dark:text-rose-400 mt-0.5">{errorMsg}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
