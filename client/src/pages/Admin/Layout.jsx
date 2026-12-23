import React from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import Sidebar from '../../components/admin/Sidebar'
import { useAppContext } from '../../Context/AppContext'
import { dashboardLinks } from '../../utils/dashboardLinks'
import { usePageTitle } from '../../utils/usePageTitle'
const Layout = () => {
    const { value } = useAppContext();
    const { setToken,navigate,setUser,user } = value;
    const { pathname } = useLocation();
    usePageTitle(dashboardLinks(user?.role || 'user').find((link) => link.path.toLowerCase() === pathname.toLowerCase())?.label);
    const logout=()=>{
      if (!window.confirm('Are you sure you want to log out?')) return;
      navigate('/');
      setToken(null);
      setUser(null);
    }
    
    return (
        <>
         <div className='flex justify-between md:justify-end items-center py-5 mx-4 sm:mx-8 md:mx-20 xl:mx-32'>
            <Link to="/" className="md:hidden text-2xl font-extrabold bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 bg-clip-text text-transparent">InkAI</Link>
            <button 
              onClick={logout} 
              className='text-sm px-8 py-2 rounded-full font-semibold bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white shadow-md transition-all duration-200 hover:from-pink-500 hover:to-indigo-500 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-indigo-400'>
              Logout
            </button>
          </div>
          <div>
            <div>
                <Sidebar/>
            </div>
            <Outlet/>
          </div>
        </>
      )      
}

export default Layout