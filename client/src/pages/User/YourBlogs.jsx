import React from 'react'
import { useAppContext } from '../../Context/AppContext'
import BlogCard from '../../components/BlogCard'
import { useInfiniteQuery } from '@tanstack/react-query'
import { useBlogActions } from '../../utils/useBlogActions'

const YourBlogCard = ({ blog }) => {
  const { togglePublish, deleteBlog } = useBlogActions(blog);
  return (
    <div className="flex flex-col gap-3">
      <BlogCard blog={blog} />
      <div className="flex gap-3 text-xs font-semibold">
        <button onClick={togglePublish} className="px-4 py-2 rounded-full text-white bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500">
          {blog.isPublished ? 'Unpublish' : 'Publish'}
        </button>
        <button onClick={deleteBlog} className="px-4 py-2 rounded-full text-zinc-100 bg-white/10 hover:bg-pink-500/30">Delete</button>
      </div>
    </div>
  );
};

const YourBlogs = () => {
  const { value } = useAppContext();
  const { axios, user } = value;

  const { data, isLoading, error, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: ['yourBlogs', user?._id],
    queryFn: async ({ pageParam }) => (await axios.get('/api/user/yourblogs', { params: { page: pageParam, limit: 12 } })).data,
    initialPageParam: 1,
    getNextPageParam: ({ page, pages }) => (page < pages ? page + 1 : undefined),
    enabled: !!user
  });

  if (isLoading) return <div className="md:ml-64 p-8 text-zinc-200">Loading...</div>;
  if (error) return <div className="md:ml-64 p-8 text-red-400">{error.message}</div>;
  const blogs = data.pages.flatMap((page) => page.blogs);

  return (
    <div className="md:ml-64 min-h-screen px-4 pt-4 pb-28 md:p-8 bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900">
      <h1 className="text-3xl sm:text-4xl font-extrabold bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent mb-10 drop-shadow-lg">Your Blogs</h1>
      {blogs.length === 0 ? (
        <div className="text-zinc-200 text-lg">You have not written any blogs yet.</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-8">
          {blogs.map((blog) => <YourBlogCard key={blog._id} blog={blog} />)}
        </div>
      )}
      {hasNextPage && (
        <button
          onClick={() => fetchNextPage()}
          disabled={isFetchingNextPage}
          className="mt-10 ml-8 px-6 py-2 rounded-full font-semibold text-white bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 disabled:opacity-50"
        >
          {isFetchingNextPage ? 'Loading...' : 'Load more'}
        </button>
      )}
    </div>
  )
}

export default YourBlogs
