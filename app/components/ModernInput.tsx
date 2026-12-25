import React from 'react';

export default function ModernInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input {...props} className={`w-full bg-[#FBF8F5] border-[#EEE7E0] border text-[#3B3633] text-base p-3.5 rounded-2xl outline-none focus:border-[#E3B3AD] transition-colors placeholder:text-[#B5ACA4] ${props.className ?? ''}`} />
  );
}
