import React from 'react'

const Pager = ({ page, pages, onChange }) => {
  if (pages <= 1) return null;
  const style = 'px-5 py-2 rounded-full font-semibold text-sm text-white bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 disabled:opacity-40 disabled:cursor-not-allowed';
  return (
    <div className='flex items-center gap-4 mt-6 text-zinc-200'>
      <button className={style} disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
      <span>Page {page} of {pages}</span>
      <button className={style} disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button>
    </div>
  );
};

export default Pager
