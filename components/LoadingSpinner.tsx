
import React, { useState, useEffect } from 'react';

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

export default LoadingSpinner;
