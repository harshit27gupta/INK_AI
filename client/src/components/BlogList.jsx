import React, { useEffect, useState } from 'react'
import { blogCategories } from '../assets/assets'
import BlogCard from './BlogCard'
import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'
import InfiniteScroll from 'react-infinite-scroll-component'
import { useAppContext } from '../Context/AppContext'

const LIMIT = 12;

const BlogList = () => {
  const { value } = useAppContext();
  const { axios, input } = value;
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState(input.trim());

  // Search after the user stops typing, not on every key press
  useEffect(() => {
    const timer = setTimeout(() => setSearch(input.trim()), 300);
    return () => clearTimeout(timer);
  }, [input]);

  const { data, isLoading, error, fetchNextPage, hasNextPage } = useInfiniteQuery({
    queryKey: ['allBlogs', category, search],
    queryFn: async ({ pageParam }) => {
      const { data } = await axios.get('/api/blog/all', { params: { page: pageParam, limit: LIMIT, category, q: search } });
      return data;
    },
    initialPageParam: 1,
    getNextPageParam: ({ page, pages }) => (page < pages ? page + 1 : undefined),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 5,
  });

  // A new post can shift the pages while someone scrolls, so drop repeated posts
  const blogs = [...new Map(data?.pages.flatMap((page) => page.blogs).map((blog) => [blog._id, blog])).values()];

  return (
    <div>
      <div className="w-fit max-w-[calc(100%-2rem)] mx-auto my-10 bg-white/10 backdrop-blur-md rounded-full shadow-lg border border-white/20 overflow-x-auto">
      <div className="flex w-max gap-2 sm:gap-8 px-4 py-2">
        {blogCategories.map((item) => (
          <div key={item} className="relative">
            <button
              onClick={() => setCategory(item)}
              className={`cursor-pointer px-4 py-1 rounded-full transition-all duration-200 ${
                category === item
                  ? "bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white shadow-lg"
                  : "text-gray-300 hover:bg-white/10 hover:text-white"
              }`}
            >
              {item}
            </button>
          </div>
        ))}
      </div>
      </div>
      {isLoading && <div className="text-center text-zinc-300">Loading...</div>}
      {error && <div className="text-center text-red-400">{error.response?.data?.message || error.message}</div>}
      {data && (
        <InfiniteScroll
          dataLength={blogs.length}
          next={fetchNextPage}
          hasMore={!!hasNextPage}
          loader={<h4 className="text-center text-zinc-300">Loading...</h4>}
          endMessage={<p className="text-center text-zinc-400 mt-8">{blogs.length ? 'No more blogs' : 'No blogs found'}</p>}
        >
          <div className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-8 mb-24 mx-8 sm:mx-16 xl:mx-40'>
            {blogs.map((blog) => <BlogCard key={blog._id} blog={blog} />)}
          </div>
        </InfiniteScroll>
      )}
    </div>
  );
};

export default BlogList;
