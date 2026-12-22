import { NavLink, useNavigate } from 'react-router-dom'
import {
  MdDashboard, MdCalendarToday, MdBook, MdTimer,
  MdAssignment, MdFlag, MdBarChart, MdNotifications,
  MdSettings, MdLogout, MdClose, MdSchool
} from 'react-icons/md'
import { useAuth } from '../../context/AuthContext'
import { getInitials } from '../../utils/helpers'

const navItems = [
  { to: '/dashboard', icon: MdDashboard, label: 'Dashboard' },
  { to: '/timetable', icon: MdCalendarToday, label: 'My Timetable' },
  { to: '/subjects', icon: MdBook, label: 'My Subjects' },
  { to: '/sessions', icon: MdTimer, label: 'Study Sessions' },
  { to: '/examinations', icon: MdAssignment, label: 'Examinations' },
  { to: '/goals', icon: MdFlag, label: 'Study Goals' },
  { to: '/progress', icon: MdBarChart, label: 'Progress Reports' },
  { to: '/notifications', icon: MdNotifications, label: 'Notifications' },
  { to: '/settings', icon: MdSettings, label: 'Settings' },
]

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-30 w-64 bg-white dark:bg-gray-800 shadow-xl flex flex-col
        transform transition-transform duration-200 ease-in-out
        lg:relative lg:translate-x-0 lg:shadow-none lg:border-r lg:border-gray-100 dark:lg:border-gray-700
        ${open ? 'translate-x-0' : '-translate-x-full'}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-gray-100 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
            <MdSchool className="text-white text-lg" />
          </div>
          <span className="font-bold text-gray-900 dark:text-white text-lg">StudyTime</span>
        </div>
        <button onClick={onClose} className="lg:hidden p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700">
          <MdClose className="text-gray-500 text-xl" />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onClose}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          >
            <Icon className="text-lg flex-shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* User + Logout */}
      <div className="px-3 py-4 border-t border-gray-100 dark:border-gray-700 space-y-2">
        <div className="flex items-center gap-3 px-2 py-2">
          <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center flex-shrink-0">
            {user?.profile_picture
              ? <img src={user.profile_picture} alt="" className="w-8 h-8 rounded-full object-cover" />
              : <span className="text-xs font-bold text-primary-700 dark:text-primary-300">{getInitials(user?.full_name)}</span>
            }
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{user?.full_name}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="sidebar-link w-full text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
        >
          <MdLogout className="text-lg" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  )
}
