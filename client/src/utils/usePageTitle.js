import { useEffect } from 'react';

export const usePageTitle = (title) => {
  useEffect(() => {
    document.title = title ? `${title} | InkAI` : 'InkAI';
    return () => { document.title = 'InkAI'; };
  }, [title]);
};
