import { assets } from '../assets/assets';

const dashboard = { path: '', label: 'Dashboard', icon: assets.home_icon };
const addBlog = { path: '/addBlog', label: 'Add blog', icon: assets.add_icon };

const LINKS = {
  admin: [
    dashboard,
    addBlog,
    { path: '/listBlog', label: 'All blogs', icon: assets.list_icon },
    { path: '/comments', label: 'Comments', icon: assets.comment_icon },
  ],
  user: [
    dashboard,
    addBlog,
    { path: '/yourblogs', label: 'Your blogs', icon: assets.list_icon },
  ],
};

export const dashboardLinks = (role) => LINKS[role].map((link) => ({ ...link, path: `/${role}${link.path}` }));
