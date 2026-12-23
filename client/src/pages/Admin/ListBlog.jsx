import React, { useState } from 'react'
import BlogTableItem from '../../components/admin/BlogTableItem'
import { useAppContext } from '../../Context/AppContext'
import Pager from '../../components/admin/Pager'
import { keepPreviousData, useQuery } from '@tanstack/react-query'

const ListBlog = () => {
    const [page, setPage] = useState(1);
    const { value } = useAppContext();
    const { axios } = value;

    const fetchBlogs = async () => {
        const { data } = await axios.get('/api/admin/blogs', { params: { page } });
        if (!data.success) throw new Error(data.message);
        return data;
    };

    const {
        data,
        isLoading: blogsLoading,
        error: blogsError
    } = useQuery({
        queryKey: ['adminBlogs', page],
        queryFn: fetchBlogs,
        placeholderData: keepPreviousData
    });

    if (blogsLoading) return <div className="md:ml-64 p-8 text-zinc-200">Loading...</div>;
    if (blogsError) return <div className="md:ml-64 p-8 text-red-400">{blogsError.message}</div>;

    return (
        <div className="md:ml-64 min-h-screen px-4 pt-4 pb-28 md:p-8 bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900">
            <h1 className="text-3xl sm:text-4xl font-extrabold bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent mb-10 drop-shadow-lg">All Blogs</h1>
            <div className='relative max-w-4xl overflow-x-auto shadow-2xl rounded-2xl scrollbar-hide bg-white/10 backdrop-blur-md border border-white/20'>
                <table className='w-full text-sm text-zinc-200'>
                    <thead className='text-xs text-zinc-300 text-left uppercase bg-white/5'>
                        <tr>
                            <th scope='col' className='px-4 py-4 xl:px-6'>#</th>
                            <th scope='col' className='px-4 py-4'>Blog Title</th>
                            <th scope='col' className='px-4 py-4 max-sm:hidden'>Date</th>
                            <th scope='col' className='px-4 py-4 max-sm:hidden'>Status</th>
                            <th scope='col' className='px-4 py-4'>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.blogs.map((blog, index) => {
                            return (
                                <BlogTableItem
                                    key={blog._id}
                                    blog={blog}
                                    index={(data.page - 1) * 10 + index + 1}
                                />
                            );
                        })}
                    </tbody>
                </table>
            </div>
            <Pager page={data.page} pages={data.pages} onChange={setPage} />
        </div>
    )
}

export default ListBlog