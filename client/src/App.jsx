import React, { lazy, Suspense, useEffect } from 'react'
import { Routes, Route, useLocation, useNavigationType } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import Home from './pages/Home'
import Newsletter from './components/Newsletter'
import { useAppContext } from './Context/AppContext'

// Only the home page is in the first download. Everything else, including the
// editor, loads when it is opened.
const Blog = lazy(() => import('./pages/Blog'))
const AdminLayout = lazy(() => import('./pages/Admin/Layout'))
const Dashboard = lazy(() => import('./pages/Admin/Dashboard'))
const ListBlog = lazy(() => import('./pages/Admin/ListBlog'))
const AddBlog = lazy(() => import('./pages/Admin/AddBlog'))
const Comments = lazy(() => import('./pages/Admin/Comments'))
const Notfound = lazy(() => import('./components/Notfound'))
const AdminLogin = lazy(() => import('./components/admin/Login'))
const UserLogin = lazy(() => import('./pages/UserLogin'))
const Register = lazy(() => import('./pages/Register'))
const RoleChoice = lazy(() => import('./pages/RoleChoice'))
const YourBlogs = lazy(() => import('./pages/User/YourBlogs'))
const NewsletterConfirm = lazy(() => import('./components/NewsletterConfirm'))
const About = lazy(() => import('./pages/About'))

const App = () => {
  const { value } = useAppContext();
  const { token, user } = value;
  const { pathname } = useLocation();
  const navigationType = useNavigationType();

  // Start a newly opened page at the top. Going back keeps the old position.
  useEffect(() => {
    if (navigationType !== 'POP') window.scrollTo(0, 0);
  }, [pathname, navigationType]);

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900">
      <Toaster/>
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-zinc-200">Loading...</div>}>
      <Routes>
        <Route path='/' element={<Home/>}/>
        <Route path='/blog/:id' element={<Blog/>}/>
        <Route path='/role-choice' element={<RoleChoice/>}/>
        <Route path='/admin-login' element={<AdminLogin/>}/>
        <Route path='/user-login' element={<UserLogin/>}/>
        <Route path='/register' element={<Register/>}/>
        {/* Admin dashboard routes */}
        <Route path='/admin' element={token && user?.role === 'admin' ? <AdminLayout/>: <AdminLogin/>}>
          <Route index element={<Dashboard/>}/>  
          <Route path='listBlog' element={<ListBlog/>}/>
          <Route path='addBlog' element={<AddBlog/>}/>
          <Route path='comments' element={<Comments/>}/>
        </Route>
        {/* User dashboard routes */}
        <Route path='/user' element={token && user?.role === 'user' ? <AdminLayout/>: <UserLogin/>}>
          <Route index element={<Dashboard/>}/>  
          <Route path='addBlog' element={<AddBlog/>}/>
          <Route path='yourblogs' element={<YourBlogs/>}/>
        </Route>
        <Route path='*' element={<Notfound/>}/>
        <Route path='/newsletter' element={<Newsletter/>}/>
        <Route path='/newsletter/confirm/:token' element={<NewsletterConfirm/>}/>
        <Route path='/about' element={<About/>}/>
      </Routes>
      </Suspense>
    </div>
  )
}

export default App