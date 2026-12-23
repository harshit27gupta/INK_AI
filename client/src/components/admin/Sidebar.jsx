import React from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useAppContext } from '../../Context/AppContext'
import { dashboardLinks } from '../../utils/dashboardLinks'

// A column on the left, or a bar at the bottom of the screen on phones.
const Sidebar = () => {
  const { value } = useAppContext();
  const role = value.user?.role || 'user';

  return (
    <aside className="fixed bottom-0 inset-x-0 z-30 bg-indigo-900 border-t border-white/10 md:border-0 md:top-0 md:right-auto md:h-full md:w-64 md:bg-transparent md:bg-gradient-to-b md:from-indigo-800 md:via-purple-800 md:to-pink-800 md:flex md:flex-col md:pt-10">
      <Link to="/" className="hidden md:block text-4xl font-extrabold bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent text-center mb-10 select-none">InkAI</Link>
      <nav aria-label="Dashboard" className="flex justify-around gap-1 p-2 md:flex-col md:justify-start md:gap-2">
        {dashboardLinks(role).map(({ path, label, icon }) => (
          <NavLink
            key={path}
            end
            to={path}
            className={({ isActive }) =>
              `flex flex-1 md:flex-none flex-col md:flex-row items-center gap-1 md:gap-3 px-2 py-2 md:px-6 md:py-3 text-xs md:text-base font-medium rounded-lg transition-all duration-200 ${
                isActive
                  ? 'bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white shadow-lg'
                  : 'text-zinc-200 hover:bg-indigo-100/10 hover:text-indigo-300'
              }`
            }
          >
            <img src={icon} alt="" className="w-5 h-5 brightness-0 invert" />
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}

export default Sidebar
