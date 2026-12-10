import React from 'react';

export default function ModernInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input {...props} className={`w-full bg-gray-50 border-gray-200 border-2 text-gray-900 text-base p-3.5 rounded-2xl outline-none focus:border-orange-600 transition-colors placeholder:text-gray-400 ${props.className ?? ''}`} />
  );
}
