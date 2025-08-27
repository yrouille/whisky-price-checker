import React, { useState, useCallback, FormEvent } from 'react';
import { CameraIcon, SearchIcon, KeyIcon, LogoutIcon } from './components/icons';
import LoadingSpinner from './components/LoadingSpinner';
import ResultsDisplay from './components/ResultsDisplay';
import { fetchWhiskyPrices } from './services/geminiService';
import type { WhiskyPriceAnalysis, GroundingChunk } from './types';

type View = 'input' | 'loading' | 'results' | 'error';

// New component for API Key Prompt
const ApiKeyPrompt: React.FC<{ onApiKeySubmit: (key: string) => void }> = ({ onApiKeySubmit }) => {
    const [localApiKey, setLocalApiKey] = useState('');

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (localApiKey.trim()) {
            onApiKeySubmit(localApiKey.trim());
        }
    };

    return (
        <div className="w-full max-w-md mx-auto p-4 md:p-6 text-white animate-fade-in">
            <div className="bg-gray-800 p-8 rounded-xl shadow-2xl space-y-6 text-center">
                <KeyIcon className="mx-auto h-12 w-12 text-amber-400" />
                <h1 className="text-2xl font-bold text-amber-200">Enter Your Gemini API Key</h1>
                <p className="text-gray-400">
                    To use this application, you need to provide your own Google Gemini API key. 
                    Your key is stored in your browser's local storage and is not sent to any server except Google's.
                </p>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <input
                        type="password"
                        value={localApiKey}
                        onChange={(e) => setLocalApiKey(e.target.value)}
                        placeholder="Paste your API key here"
                        className="w-full bg-gray-700 border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-amber-500 focus:border-amber-500"
                        required
                    />
                    <button type="submit" className="w-full flex justify-center items-center gap-2 py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-bold text-gray-900 bg-amber-500 hover:bg-amber-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-amber-500 transition-transform transform hover:scale-105">
                        Save and Continue
                    </button>
                </form>
                 <p className="text-xs text-gray-500 pt-2">
                    Don't have a key? Get one for free from {' '}
                    <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="underline text-amber-400 hover:text-amber-300">
                        Google AI Studio
                    </a>.
                </p>
            </div>
        </div>
    );
};


const App: React.FC = () => {
    // API Key state management
    const [apiKey, setApiKey] = useState<string | null>(() => localStorage.getItem('GEMINI_API_KEY'));
    
    const [view, setView] = useState<View>('input');
    const [error, setError] = useState<string | null>(null);
    const [analysisResult, setAnalysisResult] = useState<WhiskyPriceAnalysis | null>(null);
    const [userPrice, setUserPrice] = useState<number>(0);
    const [sources, setSources] = useState<GroundingChunk[]>([]);
    
    // Input state
    const [whiskyName, setWhiskyName] = useState('');
    const [price, setPrice] = useState('');
    const [storeName, setStoreName] = useState('');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);

     const handleApiKeySubmit = (key: string) => {
        localStorage.setItem('GEMINI_API_KEY', key);
        setApiKey(key);
    };

    const handleResetApiKey = () => {
        localStorage.removeItem('GEMINI_API_KEY');
        setApiKey(null);
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setImageFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const fileToBase64 = (file: File): Promise<string> =>
        new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve((reader.result as string).split(',')[1]);
            reader.onerror = (error) => reject(error);
        });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!apiKey) {
            setError("API Key is not set. Please provide one.");
            setView('error');
            return;
        }
        if ((!whiskyName && !imageFile) || !price) {
            setError("Please provide the whisky name or photo, and its price.");
            return;
        }

        setView('loading');
        setError(null);

        try {
            let imagePayload: { base64: string, mimeType: string } | null = null;
            if (imageFile) {
                const base64 = await fileToBase64(imageFile);
                imagePayload = { base64, mimeType: imageFile.type };
            }

            const { analysis, sources } = await fetchWhiskyPrices(whiskyName, imagePayload, apiKey);

            if (analysis && analysis.prices) {
                setAnalysisResult(analysis);
                setUserPrice(parseFloat(price));
                setSources(sources);
                setView('results');
            } else {
                throw new Error("Analysis failed to produce valid results.");
            }

        } catch (err: any) {
            setError(err.message || 'An unknown error occurred.');
            setView('error');
        }
    };
    
    const resetForm = useCallback(() => {
        setWhiskyName('');
        setPrice('');
        setStoreName('');
        setImageFile(null);
        setImagePreview(null);
        setAnalysisResult(null);
        setSources([]);
        setUserPrice(0);
        setError(null);
        setView('input');
        // Clear file input value
        const fileInput = document.getElementById('photo-upload') as HTMLInputElement;
        if (fileInput) {
            fileInput.value = '';
        }
    }, []);


    const renderContent = () => {
        if (!apiKey) {
            return <ApiKeyPrompt onApiKeySubmit={handleApiKeySubmit} />;
        }
        
        switch (view) {
            case 'loading':
                return <LoadingSpinner />;
            case 'results':
                return analysisResult && <ResultsDisplay analysis={analysisResult} userPrice={userPrice} sources={sources} onReset={resetForm} storeName={storeName} />;
            case 'error':
                 return (
                    <div className="text-center p-8 text-white animate-fade-in">
                        <h2 className="text-2xl font-bold text-red-500 mb-4">Analysis Failed</h2>
                        <p className="text-gray-300 mb-6">{error}</p>
                        <button onClick={view === 'error' && error?.includes('API Key') ? handleResetApiKey : resetForm} className="bg-amber-500 hover:bg-amber-600 text-gray-900 font-bold py-2 px-6 rounded-lg transition">
                            {error?.includes('API Key') ? 'Enter New API Key' : 'Try Again'}
                        </button>
                    </div>
                );
            case 'input':
            default:
                return (
                    <div className="w-full max-w-md mx-auto p-4 md:p-6 text-white animate-fade-in">
                        <div className="text-center mb-8 relative">
                            <h1 className="text-3xl md:text-4xl font-bold text-amber-200">Whisky Pricer</h1>
                            <p className="text-gray-400 mt-2">Is that bottle a good deal? Let's find out.</p>
                             <button onClick={handleResetApiKey} title="Change API Key" className="absolute top-0 right-0 p-1 text-gray-500 hover:text-amber-400 transition-colors">
                                <LogoutIcon className="w-6 h-6" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="bg-gray-800 p-6 rounded-xl shadow-2xl space-y-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">1. Snap a Photo (or enter name below)</label>
                                <div className="mt-1 flex justify-center items-center px-6 pt-5 pb-6 border-2 border-gray-600 border-dashed rounded-md h-48 bg-gray-900/50">
                                    {imagePreview ? (
                                        <div className="relative h-full w-full">
                                            <img src={imagePreview} alt="Whisky bottle preview" className="h-full w-full object-contain rounded-md" />
                                             <button 
                                                type="button"
                                                onClick={() => {
                                                    setImageFile(null);
                                                    setImagePreview(null);
                                                    const fileInput = document.getElementById('photo-upload') as HTMLInputElement;
                                                    if (fileInput) fileInput.value = '';
                                                }}
                                                className="absolute top-1 right-1 bg-red-600/70 hover:bg-red-600 text-white rounded-full p-1 text-xs"
                                                aria-label="Remove image"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="space-y-1 text-center">
                                            <CameraIcon className="mx-auto h-12 w-12 text-gray-500" />
                                            <div className="flex text-sm text-gray-400">
                                                <label htmlFor="photo-upload" className="relative cursor-pointer bg-gray-800 rounded-md font-medium text-amber-400 hover:text-amber-300 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-offset-gray-800 focus-within:ring-amber-500">
                                                    <span>Upload a file</span>
                                                    <input id="photo-upload" name="photo-upload" type="file" accept="image/*" className="sr-only" onChange={handleImageChange} />
                                                </label>
                                            </div>
                                             <p className="text-xs text-gray-500">PNG, JPG, GIF up to 10MB</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                            
                            <div>
                               <label htmlFor="whisky-name" className="block text-sm font-medium text-gray-300">Whisky Name</label>
                                <div className="mt-1">
                                    <input type="text" id="whisky-name" value={whiskyName} onChange={e => setWhiskyName(e.target.value)} placeholder="e.g., Lagavulin 16" className="w-full bg-gray-700 border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-amber-500 focus:border-amber-500"/>
                                </div>
                            </div>

                             <div>
                                <p className="block text-sm font-medium text-gray-300">2. Sighting Details</p>
                                <div className="mt-2 space-y-4">
                                    <div>
                                        <label htmlFor="store-name" className="sr-only">Store Name</label>
                                        <input 
                                            type="text" 
                                            id="store-name" 
                                            value={storeName} 
                                            onChange={e => setStoreName(e.target.value)} 
                                            placeholder="Store Name (optional)" 
                                            className="w-full bg-gray-700 border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-amber-500 focus:border-amber-500"
                                        />
                                    </div>
                                    <div>
                                        <label htmlFor="price" className="sr-only">Price (€)</label>
                                        <input type="number" id="price" value={price} onChange={e => setPrice(e.target.value)} placeholder="Price (€) e.g., 65.50" className="w-full bg-gray-700 border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-amber-500 focus:border-amber-500" step="0.01" min="0" required/>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <button type="submit" disabled={(!whiskyName && !imageFile) || !price} className="w-full flex justify-center items-center gap-2 py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-bold text-gray-900 bg-amber-500 hover:bg-amber-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-amber-500 disabled:bg-gray-600 disabled:cursor-not-allowed transition-all transform hover:scale-105 disabled:scale-100">
                                    <SearchIcon className="w-5 h-5"/>
                                    Analyze Price
                                </button>
                            </div>
                        </form>
                    </div>
                );
        }
    };
    
    return (
        <main className="min-h-screen bg-gray-900 font-sans flex items-center justify-center py-8">
            <style>
                {`
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;900&display=swap');
                body { font-family: 'Inter', sans-serif; }
                .animate-fade-in { animation: fadeIn 0.5s ease-in-out; }
                @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
                `}
            </style>
            {renderContent()}
        </main>
    );
};

export default App;
