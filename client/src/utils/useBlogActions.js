import toast from 'react-hot-toast';
import { useQueryClient } from '@tanstack/react-query';
import { useAppContext } from '../Context/AppContext';
import { refreshPostLists } from './queries';

// Publish, unpublish and delete, for the tables and the "Your Blogs" cards.
export const useBlogActions = (blog) => {
  const { value } = useAppContext();
  const queryClient = useQueryClient();

  const send = async (url) => {
    try {
      const { data } = await value.axios.post(url, { blog_id: blog._id });
      toast.success(data.message);
      refreshPostLists(queryClient);
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    }
  };

  return {
    togglePublish: () => send('/api/blog/toggle-publish'),
    deleteBlog: () => window.confirm('Are you sure you want to delete this blog?') && send('/api/blog/delete'),
  };
};
