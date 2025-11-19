'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { ImageInput } from '@/components/ui/image-input'
import { ArrowLeft, Save, Eye, X, FileText } from 'lucide-react'
import { toast } from '@/hooks/use-toast'
import { generateSlug, validateSlug } from '@/lib/slug'
import ReactMarkdown from 'react-markdown'

interface BlogPost {
  id?: string
  slug: string
  title: string
  excerpt: string
  content: string
  categoryId: string
  tags: string[]
  imageUrl?: string
  readingTime: number
  metaTitle?: string
  metaDescription?: string
  keywords: string[]
  featured: boolean
  status: 'draft' | 'published'
  publishedAt?: string
}

export default function NewPostPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [isPreviewMode, setIsPreviewMode] = useState(false)
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([])
  const [categoriesLoading, setCategoriesLoading] = useState(true)

  useEffect(() => {
    fetchCategories()
  }, [])

  const fetchCategories = async () => {
    try {
      setCategoriesLoading(true)
      const token = localStorage.getItem('authToken')
      const response = await fetch('/api/categories', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setCategories(data.categories)
      } else {
        toast({
          title: 'Error',
          description: 'Failed to fetch categories',
          variant: 'destructive',
        })
      }
    } catch (error) {
      console.error('Failed to fetch categories', error)
      toast({
        title: 'Error',
        description: 'Failed to fetch categories',
        variant: 'destructive',
      })
    } finally {
      setCategoriesLoading(false)
    }
  }

  const [formData, setFormData] = useState<BlogPost>({
    slug: '',
    title: '',
    excerpt: '',
    content: '',
    categoryId: '',
    tags: [],
    imageUrl: '',
    readingTime: 5,
    metaTitle: '',
    metaDescription: '',
    keywords: [],
    featured: false,
    status: 'draft',
  })
  const [tagInput, setTagInput] = useState('')
  const [keywordInput, setKeywordInput] = useState('')

  useEffect(() => {
    // Auto-generate slug from title
    if (formData.title && !formData.slug) {
      const generatedSlug = generateSlug(formData.title)
      setFormData(prev => ({ ...prev, slug: generatedSlug }))
    }
  }, [formData.title])

  const handleImageUpload = async (file: File): Promise<string> => {
    const token = localStorage.getItem('authToken')
    const uploadFormData = new FormData()
    uploadFormData.append('file', file)
    uploadFormData.append('folder', 'blog-posts')

    const response = await fetch('/api/uploads', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: uploadFormData,
    })

    if (!response.ok) {
      throw new Error('Failed to upload image')
    }

    const data = await response.json()
    return data.url
  }

  const handleInputChange = (field: keyof BlogPost, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  // Process tags from comma-separated input
  const processTags = (input: string) => {
    const tags = input
      .split(',')
      .map(tag => tag.trim())
      .filter(tag => tag.length > 0 && !formData.tags.includes(tag))
    
    if (tags.length > 0) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, ...tags]
      }))
    }
  }

  // Process keywords from comma-separated input
  const processKeywords = (input: string) => {
    const keywords = input
      .split(',')
      .map(keyword => keyword.trim())
      .filter(keyword => keyword.length > 0 && !formData.keywords.includes(keyword))
    
    if (keywords.length > 0) {
      setFormData(prev => ({
        ...prev,
        keywords: [...prev.keywords, ...keywords]
      }))
    }
  }

  const handleTagInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      processTags(tagInput)
      setTagInput('')
    } else if (e.key === ',') {
      e.preventDefault()
      processTags(tagInput)
      setTagInput('')
    }
  }

  const handleTagInputBlur = () => {
    if (tagInput.trim()) {
      processTags(tagInput)
      setTagInput('')
    }
  }

  const handleKeywordInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      processKeywords(keywordInput)
      setKeywordInput('')
    } else if (e.key === ',') {
      e.preventDefault()
      processKeywords(keywordInput)
      setKeywordInput('')
    }
  }

  const handleKeywordInputBlur = () => {
    if (keywordInput.trim()) {
      processKeywords(keywordInput)
      setKeywordInput('')
    }
  }

  const handleRemoveTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }))
  }

  const handleRemoveKeyword = (keywordToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      keywords: prev.keywords.filter(keyword => keyword !== keywordToRemove)
    }))
  }

  const calculateReadingTime = (content: string) => {
    const wordsPerMinute = 200
    const words = content.trim().split(/\s+/).length
    return Math.ceil(words / wordsPerMinute)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      // Validate slug
      if (!validateSlug(formData.slug)) {
        toast({
          title: 'Invalid slug',
          description: 'Please enter a valid URL-friendly slug',
          variant: 'destructive',
        })
        return
      }

      // Validate category
      if (!formData.categoryId) {
        toast({
          title: 'Validation Error',
          description: 'Please select a category',
          variant: 'destructive',
        })
        return
      }

      const token = localStorage.getItem('authToken')
      const readingTime = calculateReadingTime(formData.content)
      
      const payload = {
        ...formData,
        readingTime,
      }

      const response = await fetch('/api/blog-posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      })

      if (response.ok) {
        const post = await response.json()
        toast({
          title: 'Success',
          description: 'Post created successfully',
        })
        router.push('/admin/posts')
      } else {
        const error = await response.json()
        toast({
          title: 'Error',
          description: error.error || 'Failed to create post',
          variant: 'destructive',
        })
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An error occurred while creating post',
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Get the selected category name for display
  const selectedCategoryName = categories.find(c => c.id === formData.categoryId)?.name || ''

  if (isPreviewMode) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            onClick={() => setIsPreviewMode(false)}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Edit
          </Button>
          <h1 className="text-2xl font-bold">Preview: {formData.title}</h1>
        </div>
        
        <Card>
          <CardContent className="p-8">
            <article className="prose prose-lg max-w-none">
              <h1>{formData.title}</h1>
              {formData.excerpt && (
                <p className="text-xl text-gray-600 italic">{formData.excerpt}</p>
              )}
              <div className="flex gap-2 my-4">
                <Badge variant="outline">{selectedCategoryName}</Badge>
                {formData.tags.map(tag => (
                  <Badge key={tag} variant="secondary">{tag}</Badge>
                ))}
              </div>
              {formData.imageUrl && (
                <img 
                  src={formData.imageUrl} 
                  alt={formData.title}
                  className="w-full h-64 object-cover rounded-lg my-6"
                />
              )}
              <div className="markdown-content">
                <ReactMarkdown>{formData.content}</ReactMarkdown>
              </div>
            </article>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/posts">
            <Button variant="outline">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">New Post</h1>
            <p className="text-gray-600">Create a new blog post</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setIsPreviewMode(true)}
            disabled={!formData.title}
          >
            <Eye className="mr-2 h-4 w-4" />
            Preview
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isLoading}
          >
            <Save className="mr-2 h-4 w-4" />
            {isLoading ? 'Creating...' : 'Create Post'}
          </Button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Content</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="title">Title</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => handleInputChange('title', e.target.value)}
                    placeholder="Enter post title"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="excerpt">Excerpt</Label>
                  <Textarea
                    id="excerpt"
                    value={formData.excerpt}
                    onChange={(e) => handleInputChange('excerpt', e.target.value)}
                    placeholder="Brief description of the post"
                    rows={3}
                    required
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label htmlFor="content">Content</Label>
                    <div className="text-sm text-gray-500 flex items-center">
                      <FileText className="mr-1 h-4 w-4" />
                      Markdown format
                    </div>
                  </div>
                  <Textarea
                    id="content"
                    value={formData.content}
                    onChange={(e) => handleInputChange('content', e.target.value)}
                    placeholder="Write your post content in Markdown format..."
                    rows={16}
                    required
                    className="font-mono text-sm"
                  />
                  <div className="mt-2 text-sm text-gray-500">
                    <p>Markdown formatting tips:</p>
                    <ul className="list-disc pl-5 mt-1 space-y-1">
                      <li>Use <code className="bg-gray-100 px-1 rounded"># Heading</code> for headings</li>
                      <li>Use <code className="bg-gray-100 px-1 rounded">**bold**</code> for bold text</li>
                      <li>Use <code className="bg-gray-100 px-1 rounded">*italic*</code> for italic text</li>
                      <li>Use <code className="bg-gray-100 px-1 rounded">[link](url)</code> for links</li>
                      <li>Use <code className="bg-gray-100 px-1 rounded">![alt](image-url)</code> for images</li>
                    </ul>
                  </div>
                </div>

                <div>
                  <Label>Featured Image</Label>
                  <ImageInput
                    value={formData.imageUrl || ''}
                    onChange={(url) => handleInputChange('imageUrl', url)}
                    onUpload={handleImageUpload}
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
                <CardTitle>Publish</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="status">Status</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value) => handleInputChange('status', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="published">Published</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="featured"
                    checked={formData.featured}
                    onCheckedChange={(checked) => handleInputChange('featured', checked)}
                  />
                  <Label htmlFor="featured">Featured post</Label>
                </div>
              </CardContent>
            </Card>

            {/* Category & Tags */}
            <Card>
              <CardHeader>
                <CardTitle>Category & Tags</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="category">Category</Label>
                  {categoriesLoading ? (
                    <div className="h-10 bg-gray-200 rounded animate-pulse"></div>
                  ) : (
                    <Select
                      value={formData.categoryId}
                      onValueChange={(value) => handleInputChange('categoryId', value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map(category => (
                          <SelectItem key={category.id} value={category.id}>
                            {category.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>

                <div>
                  <Label htmlFor="tags">Tags</Label>
                  <Input
                    id="tags"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={handleTagInputKeyDown}
                    onBlur={handleTagInputBlur}
                    placeholder="Type tags separated by commas"
                    className="mb-2"
                  />
                  <div className="flex flex-wrap gap-2">
                    {formData.tags.map(tag => (
                      <Badge key={tag} variant="secondary" className="cursor-pointer">
                        {tag}
                        <X 
                          className="ml-1 h-3 w-3" 
                          onClick={() => handleRemoveTag(tag)}
                        />
                      </Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* SEO */}
            <Card>
              <CardHeader>
                <CardTitle>SEO</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="slug">Slug</Label>
                  <Input
                    id="slug"
                    value={formData.slug}
                    onChange={(e) => handleInputChange('slug', e.target.value)}
                    placeholder="url-friendly-slug"
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    URL: /posts/{formData.slug}
                  </p>
                </div>

                <div>
                  <Label htmlFor="metaTitle">Meta Title</Label>
                  <Input
                    id="metaTitle"
                    value={formData.metaTitle || ''}
                    onChange={(e) => handleInputChange('metaTitle', e.target.value)}
                    placeholder="SEO title (optional)"
                  />
                </div>

                <div>
                  <Label htmlFor="metaDescription">Meta Description</Label>
                  <Textarea
                    id="metaDescription"
                    value={formData.metaDescription || ''}
                    onChange={(e) => handleInputChange('metaDescription', e.target.value)}
                    placeholder="SEO description (optional)"
                    rows={3}
                  />
                </div>

                <div>
                  <Label htmlFor="keywords">Keywords</Label>
                  <Input
                    id="keywords"
                    value={keywordInput}
                    onChange={(e) => setKeywordInput(e.target.value)}
                    onKeyDown={handleKeywordInputKeyDown}
                    onBlur={handleKeywordInputBlur}
                    placeholder="Type keywords separated by commas"
                    className="mb-2"
                  />
                  <div className="flex flex-wrap gap-2">
                    {formData.keywords.map(keyword => (
                      <Badge key={keyword} variant="outline" className="cursor-pointer">
                        {keyword}
                        <X 
                          className="ml-1 h-3 w-3" 
                          onClick={() => handleRemoveKeyword(keyword)}
                        />
                      </Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    </div>
  )
}