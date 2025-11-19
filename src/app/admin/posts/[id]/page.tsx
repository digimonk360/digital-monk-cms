'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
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
import { ArrowLeft, Save, Eye, X, Trash2, FileText } from 'lucide-react'
import { toast } from '@/hooks/use-toast'
import { generateSlug, validateSlug } from '@/lib/slug'
import ReactMarkdown from 'react-markdown'

interface BlogPost {
  id: string
  slug: string
  title: string
  excerpt: string
  content: string
  categoryId: string
  category?: {
    id: string
    name: string
    slug: string
  }
  tags: string[]
  imageUrl?: string
  readingTime: number
  metaTitle?: string
  metaDescription?: string
  keywords: string[]
  featured: boolean
  status: 'draft' | 'published'
  publishedAt?: string
  createdAt: string
  updatedAt: string
}

export default function EditPostPage() {
  const router = useRouter()
  const params = useParams()
  const postId = params.id as string
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isPreviewMode, setIsPreviewMode] = useState(false)
  const [post, setPost] = useState<BlogPost | null>(null)
  const [tagInput, setTagInput] = useState('')
  const [keywordInput, setKeywordInput] = useState('')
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

  useEffect(() => {
    fetchPost()
  }, [postId])

  const fetchPost = async () => {
    try {
      const token = localStorage.getItem('authToken')
      const response = await fetch(`/api/blog-posts/${postId}?includeCategory=true`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const postData = await response.json()
        setPost(postData)
      } else {
        toast({
          title: 'Error',
          description: 'Failed to fetch post',
          variant: 'destructive',
        })
        router.push('/admin/posts')
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An error occurred while fetching post',
        variant: 'destructive',
      })
      router.push('/admin/posts')
    } finally {
      setIsLoading(false)
    }
  }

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
    if (!post) return
    setPost(prev => prev ? { ...prev, [field]: value } : null)
  }

  // Process tags from comma-separated input
  const processTags = (input: string) => {
    if (!post) return
    
    const tags = input
      .split(',')
      .map(tag => tag.trim())
      .filter(tag => tag.length > 0 && !post.tags.includes(tag))
    
    if (tags.length > 0) {
      setPost(prev => prev ? {
        ...prev,
        tags: [...prev.tags, ...tags]
      } : null)
    }
  }

  // Process keywords from comma-separated input
  const processKeywords = (input: string) => {
    if (!post) return
    
    const keywords = input
      .split(',')
      .map(keyword => keyword.trim())
      .filter(keyword => keyword.length > 0 && !post.keywords.includes(keyword))
    
    if (keywords.length > 0) {
      setPost(prev => prev ? {
        ...prev,
        keywords: [...prev.keywords, ...keywords]
      } : null)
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
    if (!post) return
    setPost(prev => prev ? {
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    } : null)
  }

  const handleRemoveKeyword = (keywordToRemove: string) => {
    if (!post) return
    setPost(prev => prev ? {
      ...prev,
      keywords: prev.keywords.filter(keyword => keyword !== keywordToRemove)
    } : null)
  }

  const calculateReadingTime = (content: string) => {
    const wordsPerMinute = 200
    const words = content.trim().split(/\s+/).length
    return Math.ceil(words / wordsPerMinute)
  }

  const handleSave = async () => {
    if (!post) return

    // Validate category
    if (!post.categoryId) {
      toast({
        title: 'Validation Error',
        description: 'Please select a category',
        variant: 'destructive',
      })
      return
    }

    setIsSaving(true)
    try {
      // Validate slug
      if (!validateSlug(post.slug)) {
        toast({
          title: 'Invalid slug',
          description: 'Please enter a valid URL-friendly slug',
          variant: 'destructive',
        })
        return
      }

      const token = localStorage.getItem('authToken')
      const readingTime = calculateReadingTime(post.content)

      const payload = {
        ...post,
        readingTime,
      }

      const response = await fetch(`/api/blog-posts/${post.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      })

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Post updated successfully',
        })
        fetchPost() // Refresh the data
      } else {
        const error = await response.json()
        toast({
          title: 'Error',
          description: error.error || 'Failed to update post',
          variant: 'destructive',
        })
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An error occurred while updating post',
        variant: 'destructive',
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!post || !confirm('Are you sure you want to delete this post? This action cannot be undone.')) return

    try {
      const token = localStorage.getItem('authToken')
      const response = await fetch(`/api/blog-posts/${post.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Post deleted successfully',
        })
        router.push('/admin/posts')
      } else {
        toast({
          title: 'Error',
          description: 'Failed to delete post',
          variant: 'destructive',
        })
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An error occurred while deleting post',
        variant: 'destructive',
      })
    }
  }

  // Compute category options including deleted categories
  const categoryOptions = [...categories];
  if (post && post.categoryId && !categories.some(c => c.id === post.categoryId)) {
    categoryOptions.push({ id: post.categoryId, name: `${post.categoryId} (Deleted)` });
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <div className="h-10 bg-gray-200 rounded animate-pulse w-20"></div>
          <div>
            <div className="h-8 bg-gray-200 rounded animate-pulse w-48"></div>
            <div className="h-4 bg-gray-200 rounded animate-pulse w-32 mt-2"></div>
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardContent className="p-6">
                <div className="space-y-4">
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className="h-16 bg-gray-200 rounded animate-pulse"></div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
          <div className="space-y-6">
            <Card>
              <CardContent className="p-6">
                <div className="space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-12 bg-gray-200 rounded animate-pulse"></div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    )
  }

  if (!post) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/admin/posts">
            <Button variant="outline">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Post Not Found</h1>
            <p className="text-gray-600">The requested post could not be found</p>
          </div>
        </div>
      </div>
    )
  }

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
          <h1 className="text-2xl font-bold">Preview: {post.title}</h1>
        </div>

        <Card>
          <CardContent className="p-8">
            <article className="prose prose-lg max-w-none">
              <h1>{post.title}</h1>
              {post.excerpt && (
                <p className="text-xl text-gray-600 italic">{post.excerpt}</p>
              )}
              <div className="flex gap-2 my-4">
                <Badge variant="outline">
                  {post.category?.name || categories.find(c => c.id === post.categoryId)?.name || 'Uncategorized'}
                </Badge>
                {post.tags.map(tag => (
                  <Badge key={tag} variant="secondary">{tag}</Badge>
                ))}
              </div>
              {post.imageUrl && (
                <img
                  src={post.imageUrl}
                  alt={post.title}
                  className="w-full h-64 object-cover rounded-lg my-6"
                />
              )}
              <div className="markdown-content">
                <ReactMarkdown>{post.content}</ReactMarkdown>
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
            <h1 className="text-3xl font-bold tracking-tight">Edit Post</h1>
            <p className="text-gray-600">Update blog post</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setIsPreviewMode(true)}
          >
            <Eye className="mr-2 h-4 w-4" />
            Preview
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Delete
          </Button>
          <Button
            onClick={handleSave}
            disabled={isSaving}
          >
            <Save className="mr-2 h-4 w-4" />
            {isSaving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </div>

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
                  value={post.title}
                  onChange={(e) => handleInputChange('title', e.target.value)}
                  placeholder="Enter post title"
                  required
                />
              </div>

              <div>
                <Label htmlFor="excerpt">Excerpt</Label>
                <Textarea
                  id="excerpt"
                  value={post.excerpt}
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
                  value={post.content}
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
                  value={post.imageUrl || ''}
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
                  value={post.status}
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
                  checked={post.featured}
                  onCheckedChange={(checked) => handleInputChange('featured', checked)}
                />
                <Label htmlFor="featured">Featured post</Label>
              </div>

              {post.publishedAt && (
                <div className="text-sm text-gray-500">
                  Published: {new Date(post.publishedAt).toLocaleDateString()}
                </div>
              )}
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
                    value={post.categoryId}
                    onValueChange={(value) => handleInputChange('categoryId', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categoryOptions.map(category => (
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
                  {post.tags.map(tag => (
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
                  value={post.slug}
                  onChange={(e) => handleInputChange('slug', e.target.value)}
                  placeholder="url-friendly-slug"
                />
                <p className="text-sm text-gray-500 mt-1">
                  URL: /posts/{post.slug}
                </p>
              </div>

              <div>
                <Label htmlFor="metaTitle">Meta Title</Label>
                <Input
                  id="metaTitle"
                  value={post.metaTitle || ''}
                  onChange={(e) => handleInputChange('metaTitle', e.target.value)}
                  placeholder="SEO title (optional)"
                />
              </div>

              <div>
                <Label htmlFor="metaDescription">Meta Description</Label>
                <Textarea
                  id="metaDescription"
                  value={post.metaDescription || ''}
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
                  {post.keywords.map(keyword => (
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
    </div>
  )
}