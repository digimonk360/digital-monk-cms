'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ImageInput } from '@/components/ui/image-input'
import { toast } from '@/hooks/use-toast'
import { generateSlug } from '@/lib/slug'

interface PortfolioItem {
  id?: string
  slug: string
  title: string
  client: string
  category: string
  description: string
  imageUrl?: string | null
  results: Array<{ metric: string; value: string; improvement: string }>
  technologies: string[]
  duration?: string | null
  url?: string | null
}

export default function EditPortfolioItemPage() {
  const params = useParams()
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [formData, setFormData] = useState<PortfolioItem>({
    slug: '',
    title: '',
    client: '',
    category: '',
    description: '',
    imageUrl: null,
    results: [],
    technologies: [],
    duration: null,
    url: null,
  })
  const [technologyInput, setTechnologyInput] = useState('')
  const [newResult, setNewResult] = useState({ metric: '', value: '', improvement: '' })

  useEffect(() => {
    fetchPortfolioItem()
  }, [params.id])

  const fetchPortfolioItem = async () => {
    try {
      const token = localStorage.getItem('authToken')
      const response = await fetch(`/api/portfolio/${params.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.ok) {
        const item = await response.json()
        setFormData(item)
      } else {
        toast({
          title: 'Error',
          description: 'Failed to fetch portfolio item',
          variant: 'destructive',
        })
        router.push('/admin/portfolio')
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An error occurred while fetching portfolio item',
        variant: 'destructive',
      })
      router.push('/admin/portfolio')
    } finally {
      setIsLoading(false)
    }
  }

  const handleImageUpload = async (file: File): Promise<string> => {
    const token = localStorage.getItem('authToken')
    const formData = new FormData()
    formData.append('file', file)
    formData.append('folder', 'portfolio')

    const response = await fetch('/api/uploads', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    })

    if (!response.ok) {
      throw new Error('Failed to upload image')
    }

    const data = await response.json()
    return data.url
  }

  const handleTitleChange = (title: string) => {
    setFormData(prev => ({
      ...prev,
      title,
      slug: generateSlug(title),
    }))
  }

  const addTechnology = () => {
    if (technologyInput.trim() && !formData.technologies.includes(technologyInput.trim())) {
      setFormData(prev => ({
        ...prev,
        technologies: [...prev.technologies, technologyInput.trim()]
      }))
      setTechnologyInput('')
    }
  }

  const removeTechnology = (technologyToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      technologies: prev.technologies.filter(tech => tech !== technologyToRemove)
    }))
  }

  const addResult = () => {
    if (newResult.metric && newResult.value) {
      setFormData(prev => ({
        ...prev,
        results: [...prev.results, { ...newResult }]
      }))
      setNewResult({ metric: '', value: '', improvement: '' })
    }
  }

  const removeResult = (index: number) => {
    setFormData(prev => ({
      ...prev,
      results: prev.results.filter((_, i) => i !== index)
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)

    try {
      const token = localStorage.getItem('authToken')
      const response = await fetch(`/api/portfolio/${params.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Portfolio item updated successfully',
        })
        router.push('/admin/portfolio')
      } else {
        const error = await response.json()
        toast({
          title: 'Error',
          description: error.error || 'Failed to update portfolio item',
          variant: 'destructive',
        })
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An error occurred while updating portfolio item',
        variant: 'destructive',
      })
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return <div className="flex items-center justify-center h-64">Loading...</div>
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Edit Portfolio Item</h1>
          <p className="text-gray-600">Update portfolio item</p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline" onClick={() => router.push('/admin/portfolio')}>
            Cancel
          </Button>
          <Button type="submit" form="portfolio-form" disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </div>

      <form id="portfolio-form" onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Project Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="title">Project Title</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    required
                  />
                </div>
                
                <div>
                  <Label htmlFor="slug">Slug</Label>
                  <Input
                    id="slug"
                    value={formData.slug}
                    onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value }))}
                    required
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    URL: /portfolio/{formData.slug}
                  </p>
                </div>

                <div>
                  <Label htmlFor="client">Client</Label>
                  <Input
                    id="client"
                    value={formData.client}
                    onChange={(e) => setFormData(prev => ({ ...prev, client: e.target.value }))}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="category">Category</Label>
                  <Input
                    id="category"
                    value={formData.category}
                    onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    rows={6}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="duration">Duration (optional)</Label>
                  <Input
                    id="duration"
                    value={formData.duration || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, duration: e.target.value }))}
                    placeholder="e.g., 3 months, 6 weeks"
                  />
                </div>

                <div>
                  <Label htmlFor="url">Project URL (optional)</Label>
                  <Input
                    id="url"
                    type="url"
                    value={formData.url || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, url: e.target.value }))}
                    placeholder="https://example.com"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Results */}
            <Card>
              <CardHeader>
                <CardTitle>Results & Metrics</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="result-metric">Metric</Label>
                    <Input
                      id="result-metric"
                      value={newResult.metric}
                      onChange={(e) => setNewResult(prev => ({ ...prev, metric: e.target.value }))}
                      placeholder="e.g., Traffic, Conversion"
                    />
                  </div>
                  <div>
                    <Label htmlFor="result-value">Value</Label>
                    <Input
                      id="result-value"
                      value={newResult.value}
                      onChange={(e) => setNewResult(prev => ({ ...prev, value: e.target.value }))}
                      placeholder="e.g., +150%, 2.5x"
                    />
                  </div>
                  <div>
                    <Label htmlFor="result-improvement">Improvement</Label>
                    <Input
                      id="result-improvement"
                      value={newResult.improvement}
                      onChange={(e) => setNewResult(prev => ({ ...prev, improvement: e.target.value }))}
                      placeholder="e.g., from baseline"
                    />
                  </div>
                </div>
                <Button type="button" onClick={addResult} size="sm">
                  Add Result
                </Button>

                <div className="space-y-2">
                  {formData.results.map((result, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <span className="font-medium">{result.metric}</span>: {result.value}
                        {result.improvement && (
                          <span className="text-sm text-gray-600 ml-2">({result.improvement})</span>
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => removeResult(index)}
                      >
                        ×
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Technologies */}
            <Card>
              <CardHeader>
                <CardTitle>Technologies Used</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="technology-input">Add Technology</Label>
                  <div className="flex space-x-2">
                    <Input
                      id="technology-input"
                      value={technologyInput}
                      onChange={(e) => setTechnologyInput(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTechnology())}
                      placeholder="Add a technology"
                    />
                    <Button type="button" onClick={addTechnology} size="sm">
                      Add
                    </Button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {formData.technologies.map((technology) => (
                    <Badge key={technology} variant="secondary" className="cursor-pointer" onClick={() => removeTechnology(technology)}>
                      {technology} ×
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Project Image */}
            <Card>
              <CardHeader>
                <CardTitle>Project Image</CardTitle>
              </CardHeader>
              <CardContent>
                <ImageInput
                  value={formData.imageUrl || ''}
                  onChange={(url) => setFormData(prev => ({ ...prev, imageUrl: url }))}
                  onUpload={handleImageUpload}
                />
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    </div>
  )
}