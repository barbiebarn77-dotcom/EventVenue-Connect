import { useState } from 'react';
import { Landmark } from 'lucide-react';

interface ImageWithFallbackProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle: string;
}

export function ImageWithFallback({
  src,
  alt,
  className = '',
  fallbackTitle,
}: ImageWithFallbackProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EFECE5] text-[#4A4A46] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Landmark className="w-7 h-7 mb-2 text-[#8C6D46]" strokeWidth={1.5} />
        <span className="font-display text-lg text-[#1C1C1A]">{fallbackTitle}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
