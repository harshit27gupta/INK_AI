// Call after a post is added, changed or deleted, so that every list shows it.
export const refreshPostLists = (queryClient) => {
  for (const key of ['allBlogs', 'yourBlogs', 'adminBlogs', 'dashboard', 'blog']) {
    queryClient.invalidateQueries({ queryKey: [key] });
  }
};
