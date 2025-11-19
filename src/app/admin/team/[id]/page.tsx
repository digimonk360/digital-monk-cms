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

interface TeamMember {
  id?: string
  slug: string
  name: string
  position: string
  bio: string
  imageUrl?: string | null
  expertise: string[]
  experience?: string | null
  education?: string | null
  linkedin?: string | null
  email?: string | null
}

export default function EditTeamMemberPage() {
  const params = useParams()
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [formData, setFormData] = useState<TeamMember>({
    slug: '',
    name: '',
    position: '',
    bio: '',
    imageUrl: null,
    expertise: [],
    experience: null,
    education: null,
    linkedin: null,
    email: null,
  })
  const [expertiseInput, setExpertiseInput] = useState('')

  useEffect(() => {
    fetchTeamMember()
  }, [params.id])

  const fetchTeamMember = async () => {
    try {
      const token = localStorage.getItem('authToken')
      const response = await fetch(`/api/team-members/${params.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.ok) {
        const member = await response.json()
        setFormData(member)
      } else {
        toast({
          title: 'Error',
          description: 'Failed to fetch team member',
          variant: 'destructive',
        })
        router.push('/admin/team')
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An error occurred while fetching team member',
        variant: 'destructive',
      })
      router.push('/admin/team')
    } finally {
      setIsLoading(false)
    }
  }

  const handleImageUpload = async (file: File): Promise<string> => {
    const token = localStorage.getItem('authToken')
    const formData = new FormData()
    formData.append('file', file)
    formData.append('folder', 'team')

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

  const handleNameChange = (name: string) => {
    setFormData(prev => ({
      ...prev,
      name,
      slug: generateSlug(name),
    }))
  }

  const addExpertise = () => {
    if (expertiseInput.trim() && !formData.expertise.includes(expertiseInput.trim())) {
      setFormData(prev => ({
        ...prev,
        expertise: [...prev.expertise, expertiseInput.trim()]
      }))
      setExpertiseInput('')
    }
  }

  const removeExpertise = (expertiseToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      expertise: prev.expertise.filter(expertise => expertise !== expertiseToRemove)
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)

    try {
      const token = localStorage.getItem('authToken')
      const response = await fetch(`/api/team-members/${params.id}`, {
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
          description: 'Team member updated successfully',
        })
        router.push('/admin/team')
      } else {
        const error = await response.json()
        toast({
          title: 'Error',
          description: error.error || 'Failed to update team member',
          variant: 'destructive',
        })
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An error occurred while updating team member',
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
          <h1 className="text-3xl font-bold text-gray-900">Edit Team Member</h1>
          <p className="text-gray-600">Update team member information</p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline" onClick={() => router.push('/admin/team')}>
            Cancel
          </Button>
          <Button type="submit" form="team-form" disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </div>

      <form id="team-form" onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="name">Full Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => handleNameChange(e.target.value)}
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
                    URL: /team/{formData.slug}
                  </p>
                </div>

                <div>
                  <Label htmlFor="position">Position</Label>
                  <Input
                    id="position"
                    value={formData.position}
                    onChange={(e) => setFormData(prev => ({ ...prev, position: e.target.value }))}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="bio">Biography</Label>
                  <Textarea
                    id="bio"
                    value={formData.bio}
                    onChange={(e) => setFormData(prev => ({ ...prev, bio: e.target.value }))}
                    rows={6}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="experience">Experience (optional)</Label>
                  <Textarea
                    id="experience"
                    value={formData.experience || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, experience: e.target.value }))}
                    rows={4}
                    placeholder="Work experience and background"
                  />
                </div>

                <div>
                  <Label htmlFor="education">Education (optional)</Label>
                  <Textarea
                    id="education"
                    value={formData.education || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, education: e.target.value }))}
                    rows={3}
                    placeholder="Educational background"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Expertise */}
            <Card>
              <CardHeader>
                <CardTitle>Areas of Expertise</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="expertise-input">Add Expertise</Label>
                  <div className="flex space-x-2">
                    <Input
                      id="expertise-input"
                      value={expertiseInput}
                      onChange={(e) => setExpertiseInput(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addExpertise())}
                      placeholder="Add area of expertise"
                    />
                    <Button type="button" onClick={addExpertise} size="sm">
                      Add
                    </Button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {formData.expertise.map((expertise) => (
                    <Badge key={expertise} variant="secondary" className="cursor-pointer" onClick={() => removeExpertise(expertise)}>
                      {expertise} ×
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Profile Image */}
            <Card>
              <CardHeader>
                <CardTitle>Profile Image</CardTitle>
              </CardHeader>
              <CardContent>
                <ImageInput
                  value={formData.imageUrl || ''}
                  onChange={(url) => setFormData(prev => ({ ...prev, imageUrl: url }))}
                  onUpload={handleImageUpload}
                />
              </CardContent>
            </Card>

            {/* Contact Information */}
            <Card>
              <CardHeader>
                <CardTitle>Contact Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="email">Email (optional)</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="team@company.com"
                  />
                </div>

                <div>
                  <Label htmlFor="linkedin">LinkedIn Profile (optional)</Label>
                  <Input
                    id="linkedin"
                    value={formData.linkedin || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, linkedin: e.target.value }))}
                    placeholder="https://linkedin.com/in/username"
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    </div>
  )
}