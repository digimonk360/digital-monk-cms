'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  LayoutDashboard, 
  FileText, 
  Settings, 
  Users, 
  Briefcase, 
  LogOut,
  Menu,
  X,
  List
} from 'lucide-react'
import { toast } from '@/hooks/use-toast'

const navigation = [
  { name: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { name: 'Posts', href: '/admin/posts', icon: FileText },
  { name: 'Categories', href: '/admin/categories', icon: List },
  { name: 'Services', href: '/admin/services', icon: Settings },
  { name: 'Team', href: '/admin/team', icon: Users },
  { name: 'Portfolio', href: '/admin/portfolio', icon: Briefcase },
]

interface AdminLayoutProps {
  children: React.ReactNode
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [stats, setStats] = useState({
    posts: 0,
    services: 0,
    teamMembers: 0,
    portfolioItems: 0,
  })
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    // Check authentication
    const token = localStorage.getItem('authToken')
    if (!token) {
      router.push('/login')
      return
    }

    // Fetch stats
    fetchStats()
  }, [router])

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('authToken')
      const headers = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      }

      const [postsRes, servicesRes, teamRes, portfolioRes] = await Promise.all([
        fetch('/api/blog-posts', { headers }),
        fetch('/api/services', { headers }),
        fetch('/api/team-members', { headers }),
        fetch('/api/portfolio', { headers }),
      ])

      if (postsRes.ok) {
        const postsData = await postsRes.json()
        setStats(prev => ({ ...prev, posts: postsData.pagination?.total || 0 }))
      }

      if (servicesRes.ok) {
        const servicesData = await servicesRes.json()
        setStats(prev => ({ ...prev, services: servicesData.pagination?.total || 0 }))
      }

      if (teamRes.ok) {
        const teamData = await teamRes.json()
        setStats(prev => ({ ...prev, teamMembers: teamData.pagination?.total || 0 }))
      }

      if (portfolioRes.ok) {
        const portfolioData = await portfolioRes.json()
        setStats(prev => ({ ...prev, portfolioItems: portfolioData.pagination?.total || 0 }))
      }
    } catch (error) {
      console.error('Error fetching stats:', error)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('authToken')
    localStorage.removeItem('user')
    toast({
      title: 'Logged out',
      description: 'You have been successfully logged out',
    })
    router.push('/login')
  }

  return (
    <div className="min-h-screen bg-gray-50 lg:flex">
      {/* Mobile sidebar toggle */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        >
          {isSidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </Button>
      </div>

      {/* Sidebar */}
      <div className={`
        fixed lg:relative inset-y-0 left-0 z-40 w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out
        -translate-x-full lg:translate-x-0
      `}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center justify-center h-16 px-4 border-b">
            <div className="relative w-8 h-8">
              <img
                src="/logo.svg"
                alt="Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <span className="ml-2 text-xl font-semibold">Admin CMS</span>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
            {navigation.map((item) => {
              const isActive = pathname === item.href
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`
                    flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors
                    ${isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-gray-700 hover:bg-gray-100'
                    }
                  `}
                  onClick={() => setIsSidebarOpen(false)}
                >
                  <item.icon className="mr-3 h-5 w-5" />
                  {item.name}
                </Link>
              )
            })}
          </nav>

          {/* Stats */}
          <div className="px-4 py-6 border-t">
            <h3 className="text-sm font-medium text-gray-900 mb-3">Overview</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Posts</span>
                <span className="font-medium">{stats.posts}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Services</span>
                <span className="font-medium">{stats.services}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Team</span>
                <span className="font-medium">{stats.teamMembers}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Portfolio</span>
                <span className="font-medium">{stats.portfolioItems}</span>
              </div>
            </div>
          </div>

          {/* Logout */}
          <div className="px-4 py-4 border-t">
            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={handleLogout}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>
      </div>

      {/* Overlay for mobile */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black bg-opacity-50 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Main content */}
      <div className="flex-1">
        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  )
}