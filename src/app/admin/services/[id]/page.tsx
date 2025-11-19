'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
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

// Define pricing plan interface
interface PricingPlan {
  price: string
  features: string[]
}

interface Service {
  id?: string
  slug: string
  title: string
  shortDescription: string
  description: string
  icon?: string | null
  imageUrl?: string | null
  features: string[]
  pricingBasic?: PricingPlan | null
  pricingStandard?: PricingPlan | null
  pricingPremium?: PricingPlan | null
  featured: boolean
}

export default function EditServicePage() {
  const params = useParams()
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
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
  
  // State for pricing feature inputs
  const [basicFeatureInput, setBasicFeatureInput] = useState('')
  const [standardFeatureInput, setStandardFeatureInput] = useState('')
  const [premiumFeatureInput, setPremiumFeatureInput] = useState('')

  useEffect(() => {
    fetchService()
  }, [params.id])

  const fetchService = async () => {
    try {
      const token = localStorage.getItem('authToken')
      const response = await fetch(`/api/services/${params.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.ok) {
        const service = await response.json()
        setFormData(service)
      } else {
        toast({
          title: 'Error',
          description: 'Failed to fetch service',
          variant: 'destructive',
        })
        router.push('/admin/services')
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An error occurred while fetching service',
        variant: 'destructive',
      })
      router.push('/admin/services')
    } finally {
      setIsLoading(false)
    }
  }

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

  // Functions to handle pricing features
  const addPricingFeature = (plan: 'basic' | 'standard' | 'premium', feature: string) => {
    if (!feature.trim()) return
    
    if (plan === 'basic') {
      const features = [...(formData.pricingBasic?.features || []), feature.trim()]
      setFormData(prev => ({
        ...prev,
        pricingBasic: {
          ...(prev.pricingBasic || { price: '' }),
          features
        }
      }))
      setBasicFeatureInput('')
    } else if (plan === 'standard') {
      const features = [...(formData.pricingStandard?.features || []), feature.trim()]
      setFormData(prev => ({
        ...prev,
        pricingStandard: {
          ...(prev.pricingStandard || { price: '' }),
          features
        }
      }))
      setStandardFeatureInput('')
    } else if (plan === 'premium') {
      const features = [...(formData.pricingPremium?.features || []), feature.trim()]
      setFormData(prev => ({
        ...prev,
        pricingPremium: {
          ...(prev.pricingPremium || { price: '' }),
          features
        }
      }))
      setPremiumFeatureInput('')
    }
  }

  const removePricingFeature = (plan: 'basic' | 'standard' | 'premium', featureToRemove: string) => {
    if (plan === 'basic') {
      const features = (formData.pricingBasic?.features || []).filter(feature => feature !== featureToRemove)
      setFormData(prev => ({
        ...prev,
        pricingBasic: prev.pricingBasic ? {
          ...prev.pricingBasic,
          features
        } : null
      }))
    } else if (plan === 'standard') {
      const features = (formData.pricingStandard?.features || []).filter(feature => feature !== featureToRemove)
      setFormData(prev => ({
        ...prev,
        pricingStandard: prev.pricingStandard ? {
          ...prev.pricingStandard,
          features
        } : null
      }))
    } else if (plan === 'premium') {
      const features = (formData.pricingPremium?.features || []).filter(feature => feature !== featureToRemove)
      setFormData(prev => ({
        ...prev,
        pricingPremium: prev.pricingPremium ? {
          ...prev.pricingPremium,
          features
        } : null
      }))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)

    try {
      const token = localStorage.getItem('authToken')
      const response = await fetch(`/api/services/${params.id}`, {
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
          description: 'Service updated successfully',
        })
        router.push('/admin/services')
      } else {
        const error = await response.json()
        toast({
          title: 'Error',
          description: error.error || 'Failed to update service',
          variant: 'destructive',
        })
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An error occurred while updating service',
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
          <h1 className="text-3xl font-bold text-gray-900">Edit Service</h1>
          <p className="text-gray-600">Update service</p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline" onClick={() => router.push('/admin/services')}>
            Cancel
          </Button>
          <Button type="submit" form="service-form" disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Save Changes'}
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
              <CardContent className="space-y-6">
                {/* Basic Plan */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Basic Plan</h3>
                  <div>
                    <Label htmlFor="basic-price">Price</Label>
                    <Input
                      id="basic-price"
                      value={formData.pricingBasic?.price || ''}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        pricingBasic: {
                          ...(prev.pricingBasic || { features: [] }),
                          price: e.target.value
                        }
                      }))}
                      placeholder="$29"
                    />
                  </div>
                  <div>
                    <Label htmlFor="basic-features">Features</Label>
                    <div className="flex space-x-2">
                      <Input
                        id="basic-features"
                        value={basicFeatureInput}
                        onChange={(e) => setBasicFeatureInput(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addPricingFeature('basic', basicFeatureInput))}
                        placeholder="Add a feature"
                      />
                      <Button type="button" onClick={() => addPricingFeature('basic', basicFeatureInput)} size="sm">
                        Add
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {(formData.pricingBasic?.features || []).map((feature) => (
                        <Badge key={feature} variant="secondary" className="cursor-pointer" onClick={() => removePricingFeature('basic', feature)}>
                          {feature} ×
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Standard Plan */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Standard Plan</h3>
                  <div>
                    <Label htmlFor="standard-price">Price</Label>
                    <Input
                      id="standard-price"
                      value={formData.pricingStandard?.price || ''}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        pricingStandard: {
                          ...(prev.pricingStandard || { features: [] }),
                          price: e.target.value
                        }
                      }))}
                      placeholder="$59"
                    />
                  </div>
                  <div>
                    <Label htmlFor="standard-features">Features</Label>
                    <div className="flex space-x-2">
                      <Input
                        id="standard-features"
                        value={standardFeatureInput}
                        onChange={(e) => setStandardFeatureInput(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addPricingFeature('standard', standardFeatureInput))}
                        placeholder="Add a feature"
                      />
                      <Button type="button" onClick={() => addPricingFeature('standard', standardFeatureInput)} size="sm">
                        Add
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {(formData.pricingStandard?.features || []).map((feature) => (
                        <Badge key={feature} variant="secondary" className="cursor-pointer" onClick={() => removePricingFeature('standard', feature)}>
                          {feature} ×
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Premium Plan */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Premium Plan</h3>
                  <div>
                    <Label htmlFor="premium-price">Price</Label>
                    <Input
                      id="premium-price"
                      value={formData.pricingPremium?.price || ''}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        pricingPremium: {
                          ...(prev.pricingPremium || { features: [] }),
                          price: e.target.value
                        }
                      }))}
                      placeholder="$99"
                    />
                  </div>
                  <div>
                    <Label htmlFor="premium-features">Features</Label>
                    <div className="flex space-x-2">
                      <Input
                        id="premium-features"
                        value={premiumFeatureInput}
                        onChange={(e) => setPremiumFeatureInput(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addPricingFeature('premium', premiumFeatureInput))}
                        placeholder="Add a feature"
                      />
                      <Button type="button" onClick={() => addPricingFeature('premium', premiumFeatureInput)} size="sm">
                        Add
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {(formData.pricingPremium?.features || []).map((feature) => (
                        <Badge key={feature} variant="secondary" className="cursor-pointer" onClick={() => removePricingFeature('premium', feature)}>
                          {feature} ×
                        </Badge>
                      ))}
                    </div>
                  </div>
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