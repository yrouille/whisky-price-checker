import React, { useMemo } from 'react';
import PriceChart from './PriceChart';
import { ShareIcon, BackIcon, TrophyIcon } from './icons';
import { Verdict } from '../types';
import type { WhiskyPriceAnalysis, GroundingChunk } from '../types';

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

export default ResultsDisplay;