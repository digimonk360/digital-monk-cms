'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { 
  FileText, 
  Settings, 
  Users, 
  Briefcase, 
  TrendingUp,
  Plus,
  Eye
} from 'lucide-react'
import Link from 'next/link'

interface DashboardStats {
  posts: number
  services: number
  teamMembers: number
  portfolioItems: number
  recentActivity: Array<{
    id: string
    type: string
    title: string
    action: string
    timestamp: string
  }>
}

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    posts: 0,
    services: 0,
    teamMembers: 0,
    portfolioItems: 0,
    recentActivity: []
  })
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      const token = localStorage.getItem('authToken')
      const headers = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      }

      const [postsRes, servicesRes, teamRes, portfolioRes] = await Promise.all([
        fetch('/api/blog-posts?limit=5', { headers }),
        fetch('/api/services?limit=5', { headers }),
        fetch('/api/team-members?limit=5', { headers }),
        fetch('/api/portfolio?limit=5', { headers }),
      ])

      const dashboardStats: DashboardStats = {
        posts: 0,
        services: 0,
        teamMembers: 0,
        portfolioItems: 0,
        recentActivity: []
      }

      if (postsRes.ok) {
        const postsData = await postsRes.json()
        dashboardStats.posts = postsData.pagination?.total || 0
        dashboardStats.recentActivity.push(
          ...postsData.posts.slice(0, 3).map((post: any) => ({
            id: post.id,
            type: 'post',
            title: post.title,
            action: post.status === 'published' ? 'Published' : 'Draft',
            timestamp: post.createdAt
          }))
        )
      }

      if (servicesRes.ok) {
        const servicesData = await servicesRes.json()
        dashboardStats.services = servicesData.pagination?.total || 0
        dashboardStats.recentActivity.push(
          ...servicesData.services.slice(0, 2).map((service: any) => ({
            id: service.id,
            type: 'service',
            title: service.title,
            action: 'Created',
            timestamp: service.createdAt
          }))
        )
      }

      if (teamRes.ok) {
        const teamData = await teamRes.json()
        dashboardStats.teamMembers = teamData.pagination?.total || 0
        dashboardStats.recentActivity.push(
          ...teamData.teamMembers.slice(0, 2).map((member: any) => ({
            id: member.id,
            type: 'team',
            title: member.name,
            action: 'Added',
            timestamp: member.createdAt
          }))
        )
      }

      if (portfolioRes.ok) {
        const portfolioData = await portfolioRes.json()
        dashboardStats.portfolioItems = portfolioData.pagination?.total || 0
        dashboardStats.recentActivity.push(
          ...portfolioData.portfolioItems.slice(0, 2).map((item: any) => ({
            id: item.id,
            type: 'portfolio',
            title: item.title,
            action: 'Added',
            timestamp: item.createdAt
          }))
        )
      }

      // Sort recent activity by timestamp
      dashboardStats.recentActivity.sort((a, b) => 
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      )

      setStats(dashboardStats)
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60))
    
    if (diffInHours < 1) return 'Just now'
    if (diffInHours < 24) return `${diffInHours}h ago`
    if (diffInHours < 48) return 'Yesterday'
    return date.toLocaleDateString()
  }

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'post': return <FileText className="h-4 w-4" />
      case 'service': return <Settings className="h-4 w-4" />
      case 'team': return <Users className="h-4 w-4" />
      case 'portfolio': return <Briefcase className="h-4 w-4" />
      default: return <TrendingUp className="h-4 w-4" />
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-gray-200 rounded animate-pulse"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-gray-600">Welcome to your admin panel</p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/posts/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              New Post
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Posts</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.posts}</div>
            <p className="text-xs text-muted-foreground">
              Blog posts and articles
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Services</CardTitle>
            <Settings className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.services}</div>
            <p className="text-xs text-muted-foreground">
              Available services
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Team Members</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.teamMembers}</div>
            <p className="text-xs text-muted-foreground">
              Team and staff
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Portfolio Items</CardTitle>
            <Briefcase className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.portfolioItems}</div>
            <p className="text-xs text-muted-foreground">
              Portfolio projects
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>
            Latest updates and changes across your content
          </CardDescription>
        </CardHeader>
        <CardContent>
          {stats.recentActivity.length > 0 ? (
            <div className="space-y-4">
              {stats.recentActivity.slice(0, 8).map((activity) => (
                <div key={activity.id} className="flex items-center space-x-4">
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center w-8 h-8 bg-gray-100 rounded-full">
                      {getActivityIcon(activity.type)}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {activity.title}
                    </p>
                    <p className="text-sm text-gray-500">
                      {activity.action} • {formatTimestamp(activity.timestamp)}
                    </p>
                  </div>
                  <div className="flex-shrink-0">
                    <Button variant="ghost" size="sm">
                      <Eye className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500">No recent activity</p>
              <p className="text-sm text-gray-400 mt-1">
                Start creating content to see activity here
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}