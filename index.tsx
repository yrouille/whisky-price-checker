// React and ReactDOM are essential imports from CDN
import React, { useState, useEffect, useCallback, useMemo, FormEvent } from 'react';
import ReactDOM from 'react-dom/client';

// External libraries from CDN via importmap
import { GoogleGenAI } from "@google/genai";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';


// --- START OF INLINED FILE: types.ts ---
interface ShopPrice {
  shopName: string;
  price: number;
  url: string;
}

interface WhiskyPriceAnalysis {
  whiskyName: string;
  prices: ShopPrice[];
}

interface GroundingChunk {
  web: {
    uri: string;
    title: string;
  };
}

enum Verdict {
  GREAT_DEAL = "Great Deal",
  GOOD_DEAL = "Good Deal",
  AVERAGE = "Average Price",
  EXPENSIVE = "A Bit Pricey",
  OVERPRICED = "Overpriced"
}
// --- END OF INLINED FILE: types.ts ---


// --- START OF INLINED FILE: components/icons.tsx ---
const CameraIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

const SearchIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);

const ShareIcon = ({ className }: { className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12s-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6.002l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.368a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z" />
    </svg>
);

const BackIcon = ({ className }: { className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
    </svg>
);

const TrophyIcon = ({ className }: { className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 20 20" fill="currentColor">
        <path d="M10 2a.75.75 0 01.75.75v1.5h3.75a.75.75 0 010 1.5H14v1.528A2.25 2.25 0 0111.75 10h-3.5A2.25 2.25 0 016 7.778V6.25H5.25a.75.75 0 010-1.5H9V2.75A.75.75 0 0110 2zM5.11 9.34a.75.75 0 01.75.75v3.16a2.25 2.25 0 002.25 2.25h3.78a2.25 2.25 0 002.25-2.25v-3.16a.75.75 0 011.5 0v3.16a3.75 3.75 0 01-3.75 3.75h-3.78a3.75 3.75 0 01-3.75-3.75v-3.16a.75.75 0 01.75-.75z" />
    </svg>
);

const KeyIcon = ({ className }: { className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H5v-2H3v-2H1v-4a6 6 0 016-6h2a6 6 0 016 6zM15 7V5a2 2 0 00-2-2h-2a2 2 0 00-2 2v2" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 11a2 2 0 100-4 2 2 0 000 4z" />
    </svg>
);

const LogoutIcon = ({ className }: { className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
    </svg>
);
// --- END OF INLINED FILE: components/icons.tsx ---


// --- START OF INLINED FILE: services/geminiService.ts ---
const fileToGenerativePart = (base64: string, mimeType: string) => {
  return {
    inlineData: {
      data: base64,
      mimeType,
    },
  };
};

const cleanJsonString = (text: string): string => {
    const match = text.match(/```json\s*([\s\S]*?)\s*```/);
    return match ? match[1] : text;
};

const fetchWhiskyPrices = async (
    name: string, 
    image: { base64: string, mimeType: string } | null,
    apiKey: string
): Promise<{ analysis: WhiskyPriceAnalysis, sources: GroundingChunk[] }> => {
    if (!apiKey) {
        throw new Error("API Key is missing.");
    }
    const ai = new GoogleGenAI({ apiKey });

    const model = 'gemini-2.5-flash';

    const textPrompt = `You are a whisky price expert. Your goal is to identify the whisky provided and find its price across multiple online stores, with a strong preference for French retailers.
    
    1. Identify the exact whisky from the provided text prompt ${name ? `(name: "${name}")` : ''} and/or image.
    2. Use Google Search to find current prices for this specific whisky from at least 5 different online retailers. Prioritize searching for stores in France (.fr domains or stores known to operate in France).
    3. Return your findings as a single JSON object inside a JSON markdown block. The JSON object must conform to this structure: { "whiskyName": "Full Whisky Name", "prices": [{ "shopName": "Retailer Name", "price": 123.45, "url": "https://example.com/product" }] }.
    4. Ensure the prices are numeric and in Euros. Do not include any text other than the JSON object. If you cannot find enough data, return an empty prices array.`;
    
    const contents = image 
        ? { parts: [fileToGenerativePart(image.base64, image.mimeType), { text: textPrompt }] }
        : textPrompt;

    try {
        const response = await ai.models.generateContent({
            model,
            contents,
            config: {
                tools: [{ googleSearch: {} }],
            },
        });
        
        if (!response.text) {
            throw new Error("API returned no text in response.");
        }

        const jsonString = cleanJsonString(response.text);
        const analysis: WhiskyPriceAnalysis = JSON.parse(jsonString);

        if (!analysis.whiskyName || !Array.isArray(analysis.prices)) {
             throw new Error("Invalid JSON structure received from API.");
        }

        const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks as GroundingChunk[] || [];

        return { analysis, sources };

    } catch (error) {
        console.error("Error fetching whisky prices:", error);
        throw new Error("Failed to analyze whisky price. The model might be unable to identify the whisky or find prices.");
    }
};
// --- END OF INLINED FILE: services/geminiService.ts ---


// --- START OF INLINED FILE: components/LoadingSpinner.tsx ---
const messages = [
  "Identifying your whisky...",
  "Searching the web for prices...",
  "Comparing deals from different retailers...",
  "Building your price analysis...",
  "Almost there, pouring the results...",
];

const LoadingSpinner: React.FC = () => {
    const [messageIndex, setMessageIndex] = useState(0);

    useEffect(() => {
        const intervalId = setInterval(() => {
            setMessageIndex(prevIndex => (prevIndex + 1) % messages.length);
        }, 3000);

        return () => clearInterval(intervalId);
    }, []);


  return (
    <div className="flex flex-col items-center justify-center h-full text-center p-4">
      <div className="w-16 h-16 border-4 border-amber-400 border-t-transparent border-solid rounded-full animate-spin"></div>
      <p className="mt-4 text-lg text-amber-100 font-semibold">Analyzing Price</p>
      <p className="mt-2 text-gray-400 transition-opacity duration-500">{messages[messageIndex]}</p>
    </div>
  );
};
// --- END OF INLINED FILE: components/LoadingSpinner.tsx ---


// --- START OF INLINED FILE: components/PriceChart.tsx ---
interface PriceChartProps {
  prices: ShopPrice[];
  userPrice: number;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-gray-700 p-2 border border-gray-600 rounded-lg shadow-lg">
        <p className="label text-white font-bold">{`${label}`}</p>
        <p className="intro text-amber-300">{`Price: €${payload[0].value.toFixed(2)}`}</p>
      </div>
    );
  }
  return null;
};

const PriceChart: React.FC<PriceChartProps> = ({ prices, userPrice }) => {
  const chartData = [
    ...prices.map(p => ({ name: p.shopName, price: p.price })),
    { name: 'Your Price', price: userPrice }
  ].sort((a, b) => a.price - b.price);

  return (
    <div className="w-full h-64 md:h-80">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
          <XAxis dataKey="name" tick={{ fill: '#d1d5db' }} stroke="#4b5563" angle={-25} textAnchor="end" height={60} interval={0} />
          <YAxis tick={{ fill: '#d1d5db' }} stroke="#4b5563" />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(251, 191, 36, 0.1)' }}/>
          <Bar dataKey="price" radius={[4, 4, 0, 0]}>
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.name === 'Your Price' ? '#F59E0B' : '#6b7280'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
// --- END OF INLINED FILE: components/PriceChart.tsx ---


// --- START OF INLINED FILE: components/ResultsDisplay.tsx ---
interface ResultsDisplayProps {
  analysis: WhiskyPriceAnalysis;
  userPrice: number;
  storeName?: string;
  sources: GroundingChunk[];
  onReset: () => void;
}

const ResultsDisplay: React.FC<ResultsDisplayProps> = ({ analysis, userPrice, storeName, sources, onReset }) => {
  const { verdict, verdictColor, verdictMessage } = useMemo(() => {
    if (!analysis.prices.length) {
        return { 
            verdict: Verdict.AVERAGE, 
            verdictColor: 'text-yellow-400', 
            verdictMessage: "Couldn't find enough online prices to compare." 
        };
    }
    const onlinePrices = analysis.prices.map(p => p.price);
    const minPrice = Math.min(...onlinePrices);
    const maxPrice = Math.max(...onlinePrices);
    const avgPrice = onlinePrices.reduce((a, b) => a + b, 0) / onlinePrices.length;

    let verdict;
    let verdictColor;
    let verdictMessage;

    if (userPrice <= minPrice * 1.05) { // Within 5% of the minimum
      verdict = Verdict.GREAT_DEAL;
      verdictColor = 'text-green-400';
      verdictMessage = `This is an excellent price, beating most online retailers.`;
    } else if (userPrice < avgPrice) {
      verdict = Verdict.GOOD_DEAL;
      verdictColor = 'text-emerald-400';
      verdictMessage = `A solid deal, priced below the online average.`;
    } else if (userPrice <= avgPrice * 1.1) { // Within 10% above average
      verdict = Verdict.AVERAGE;
      verdictColor = 'text-yellow-400';
      verdictMessage = `This is a standard price, similar to the online average.`;
    } else if (userPrice <= maxPrice) {
      verdict = Verdict.EXPENSIVE;
      verdictColor = 'text-orange-400';
      verdictMessage = `You can likely find this cheaper online.`;
    } else {
      verdict = Verdict.OVERPRICED;
      verdictColor = 'text-red-500';
      verdictMessage = `This is significantly more expensive than online prices.`;
    }

    return { verdict, verdictColor, verdictMessage };
  }, [analysis.prices, userPrice]);

  const bestDeal = useMemo(() => {
    if (!analysis.prices || analysis.prices.length === 0) {
        return null;
    }
    return analysis.prices.reduce((best, current) => 
        current.price < best.price ? current : best
    );
  }, [analysis.prices]);

  const handleShare = async () => {
    const storeInfo = storeName ? ` at ${storeName}` : '';
    const shareText = `Whisky Deal Check: I found "${analysis.whiskyName}" for €${userPrice.toFixed(2)}${storeInfo}. Verdict: ${verdict}! #WhiskyPriceCheck`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Whisky Price Check',
          text: shareText,
        });
      } catch (error) {
        console.error('Error sharing:', error);
      }
    } else {
      // Fallback for desktop or unsupported browsers
      const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;
      window.open(whatsappUrl, '_blank');
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto p-4 md:p-6 text-white animate-fade-in">
      <div className="bg-gray-800 rounded-xl shadow-2xl overflow-hidden">
        <div className="p-6">
            <button onClick={onReset} className="flex items-center gap-2 text-amber-300 hover:text-amber-100 transition-colors mb-4">
                <BackIcon className="w-5 h-5" />
                <span>Check Another</span>
            </button>
          <h1 className="text-2xl md:text-3xl font-bold text-amber-200">{analysis.whiskyName}</h1>
          <p className="text-lg text-gray-300 mt-1">
            Your price{storeName ? ` at ${storeName}` : ''}: <span className="font-bold text-white">€{userPrice.toFixed(2)}</span>
          </p>
        </div>

        <div className="bg-gray-800/50 p-6 border-y-2 border-gray-700/50">
          <h2 className={`text-2xl font-bold text-center ${verdictColor}`}>{verdict}</h2>
          <p className="text-center text-gray-300 mt-2">{verdictMessage}</p>
        </div>

        {bestDeal && (
            <div className="p-6 bg-emerald-900/50">
                <div className="flex justify-center items-center gap-3">
                    <TrophyIcon className="w-7 h-7 text-amber-300" />
                    <h3 className="text-xl font-semibold text-center text-amber-200">Best Price Found</h3>
                </div>
                <div className="mt-3 text-center">
                    <p className="text-4xl font-bold text-white">€{bestDeal.price.toFixed(2)}</p>
                    <a href={bestDeal.url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-gray-300 hover:text-amber-300 transition-colors group">
                        at <span className="font-semibold underline group-hover:text-amber-200">{bestDeal.shopName}</span>
                    </a>
                </div>
            </div>
        )}

        <div className="p-6">
          <h3 className="text-xl font-semibold mb-4 text-gray-200">Price Comparison</h3>
          <PriceChart prices={analysis.prices} userPrice={userPrice} />
        </div>
        
        {sources.length > 0 && (
            <div className="p-6 border-t border-gray-700">
                <h3 className="text-lg font-semibold mb-3 text-gray-300">Sources Found Online:</h3>
                <div className="max-h-32 overflow-y-auto pr-2">
                <ul className="space-y-2">
                    {sources.map((source, index) => (
                    <li key={index} className="text-sm">
                        <a href={source.web.uri} target="_blank" rel="noopener noreferrer" className="text-amber-400 hover:text-amber-200 truncate block">
                        {source.web.title}
                        </a>
                    </li>
                    ))}
                </ul>
                </div>
            </div>
        )}

        <div className="p-6 bg-gray-900/50 flex justify-center">
            <button onClick={handleShare} className="w-full md:w-auto flex items-center justify-center gap-3 bg-amber-500 hover:bg-amber-600 text-gray-900 font-bold py-3 px-6 rounded-lg transition-transform transform hover:scale-105">
                <ShareIcon className="w-6 h-6" />
                <span>Share Result</span>
            </button>
        </div>
      </div>
    </div>
  );
};
// --- END OF INLINED FILE: components/ResultsDisplay.tsx ---


// --- START OF INLINED FILE: App.tsx ---
type View = 'input' | 'loading' | 'results' | 'error';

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
// --- END OF INLINED FILE: App.tsx ---


// --- START OF ORIGINAL index.tsx ---
const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
// --- END OF ORIGINAL index.tsx ---
