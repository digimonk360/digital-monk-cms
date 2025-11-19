'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { ImageInput } from '@/components/ui/image-input'
import { toast } from '@/hooks/use-toast'
import { generateSlug } from '@/lib/slug'

interface Service {
  id?: string
  slug: string
  title: string
  shortDescription: string
  description: string
  icon?: string | null
  imageUrl?: string | null
  features: string[]
  pricingBasic?: object | null
  pricingStandard?: object | null
  pricingPremium?: object | null
  featured: boolean
}

export default function NewServicePage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState<Service>({
    slug: '',
    title: '',
    shortDescription: '',
    description: '',
    icon: null,
    imageUrl: null,
    features: [],
    pricingBasic: null,
    pricingStandard: null,
    pricingPremium: null,
    featured: false,
  })
  const [featureInput, setFeatureInput] = useState('')

  const handleImageUpload = async (file: File): Promise<string> => {
    const token = localStorage.getItem('authToken')
    const formData = new FormData()
    formData.append('file', file)
    formData.append('folder', 'services')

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

  const addFeature = () => {
    if (featureInput.trim() && !formData.features.includes(featureInput.trim())) {
      setFormData(prev => ({
        ...prev,
        features: [...prev.features, featureInput.trim()]
      }))
      setFeatureInput('')
    }
  }

  const removeFeature = (featureToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      features: prev.features.filter(feature => feature !== featureToRemove)
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const token = localStorage.getItem('authToken')
      const response = await fetch('/api/services', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Service created successfully',
        })
        router.push('/admin/services')
      } else {
        const error = await response.json()
        toast({
          title: 'Error',
          description: error.error || 'Failed to create service',
          variant: 'destructive',
        })
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An error occurred while creating service',
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">New Service</h1>
          <p className="text-gray-600">Create a new service</p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline" onClick={() => router.push('/admin/services')}>
            Cancel
          </Button>
          <Button type="submit" form="service-form" disabled={isLoading}>
            {isLoading ? 'Creating...' : 'Create Service'}
          </Button>
        </div>
      </div>

      <form id="service-form" onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Service Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="title">Title</Label>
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
                    URL: /services/{formData.slug}
                  </p>
                </div>

                <div>
                  <Label htmlFor="short-description">Short Description</Label>
                  <Textarea
                    id="short-description"
                    value={formData.shortDescription}
                    onChange={(e) => setFormData(prev => ({ ...prev, shortDescription: e.target.value }))}
                    rows={3}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    rows={8}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="icon">Icon (optional)</Label>
                  <Input
                    id="icon"
                    value={formData.icon || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, icon: e.target.value }))}
                    placeholder="Icon name or emoji"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Features */}
            <Card>
              <CardHeader>
                <CardTitle>Features</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="feature-input">Add Feature</Label>
                  <div className="flex space-x-2">
                    <Input
                      id="feature-input"
                      value={featureInput}
                      onChange={(e) => setFeatureInput(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addFeature())}
                      placeholder="Add a feature"
                    />
                    <Button type="button" onClick={addFeature} size="sm">
                      Add
                    </Button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {formData.features.map((feature) => (
                    <Badge key={feature} variant="secondary" className="cursor-pointer" onClick={() => removeFeature(feature)}>
                      {feature} ×
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Pricing */}
            <Card>
              <CardHeader>
                <CardTitle>Pricing (Optional)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="pricing-basic">Basic Plan (JSON)</Label>
                  <Textarea
                    id="pricing-basic"
                    value={formData.pricingBasic ? JSON.stringify(formData.pricingBasic, null, 2) : ''}
                    onChange={(e) => {
                      try {
                        const value = e.target.value.trim()
                        setFormData(prev => ({
                          ...prev,
                          pricingBasic: value ? JSON.parse(value) : null
                        }))
                      } catch {
                        // Invalid JSON, ignore
                      }
                    }}
                    rows={4}
                    placeholder='{"price": "$29", "features": ["Feature 1", "Feature 2"]}'
                  />
                </div>

                <div>
                  <Label htmlFor="pricing-standard">Standard Plan (JSON)</Label>
                  <Textarea
                    id="pricing-standard"
                    value={formData.pricingStandard ? JSON.stringify(formData.pricingStandard, null, 2) : ''}
                    onChange={(e) => {
                      try {
                        const value = e.target.value.trim()
                        setFormData(prev => ({
                          ...prev,
                          pricingStandard: value ? JSON.parse(value) : null
                        }))
                      } catch {
                        // Invalid JSON, ignore
                      }
                    }}
                    rows={4}
                    placeholder='{"price": "$59", "features": ["Feature 1", "Feature 2", "Feature 3"]}'
                  />
                </div>

                <div>
                  <Label htmlFor="pricing-premium">Premium Plan (JSON)</Label>
                  <Textarea
                    id="pricing-premium"
                    value={formData.pricingPremium ? JSON.stringify(formData.pricingPremium, null, 2) : ''}
                    onChange={(e) => {
                      try {
                        const value = e.target.value.trim()
                        setFormData(prev => ({
                          ...prev,
                          pricingPremium: value ? JSON.parse(value) : null
                        }))
                      } catch {
                        // Invalid JSON, ignore
                      }
                    }}
                    rows={4}
                    placeholder='{"price": "$99", "features": ["All features", "Priority support"]}'
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Publish Settings */}
            <Card>
              <CardHeader>
                <CardTitle>Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="featured"
                    checked={formData.featured}
                    onCheckedChange={(checked) => 
                      setFormData(prev => ({ ...prev, featured: checked }))
                    }
                  />
                  <Label htmlFor="featured">Featured service</Label>
                </div>
              </CardContent>
            </Card>

            {/* Service Image */}
            <Card>
              <CardHeader>
                <CardTitle>Service Image</CardTitle>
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