import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { MdMenu, MdNotifications, MdSearch, MdLightMode, MdDarkMode } from 'react-icons/md'
import { useAuth } from '../../context/AuthContext'
import { settingsAPI } from '../../services/api'
import toast from 'react-hot-toast'

export default function Navbar({ onMenuClick }) {
  const { user, updateUser } = useAuth()
  const navigate = useNavigate()
  const [isDark, setIsDark] = useState(user?.theme === 'dark')

  useEffect(() => {
    setIsDark(user?.theme === 'dark')
  }, [user?.theme])

  const toggleTheme = async () => {
    const newTheme = isDark ? 'light' : 'dark'
    setIsDark(!isDark)
    document.documentElement.classList.toggle('dark', newTheme === 'dark')
    updateUser({ theme: newTheme })
    try {
      await settingsAPI.updateProfile({ theme: newTheme })
    } catch {
      toast.error('Could not save theme preference.')
    }
  }

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  })

  return (
    <header className="bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 px-4 py-3 flex items-center gap-4">
      <button
        onClick={onMenuClick}
        className="lg:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500"
      >
        <MdMenu className="text-xl" />
      </button>

      <div className="flex-1 min-w-0">
        <p className="text-xs text-gray-500 dark:text-gray-400 hidden sm:block">{today}</p>
        <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
          Welcome back, {user?.full_name?.split(' ')[0] || 'Student'} 👋
        </h2>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400"
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {isDark ? <MdLightMode className="text-xl" /> : <MdDarkMode className="text-xl" />}
        </button>
        <button
          onClick={() => navigate('/notifications')}
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400 relative"
        >
          <MdNotifications className="text-xl" />
        </button>
      </div>
    </header>
  )
}
