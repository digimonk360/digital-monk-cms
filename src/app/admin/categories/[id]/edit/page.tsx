'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft, Save, Eye, X, Trash2 } from 'lucide-react'
import { toast } from '@/hooks/use-toast'
import { generateSlug, validateSlug } from '@/lib/slug'
import { Badge } from '@/components/ui/badge'

interface Category {
    id: string
    name: string
    slug: string
    description?: string
    color?: string
    metaTitle?: string
    metaDescription?: string
    keywords: string[]
    createdAt: string
    updatedAt: string
}

export default function EditCategoryPage() {
    const router = useRouter()
    const params = useParams()
    const categoryId = params.id as string
    const [isLoading, setIsLoading] = useState(true)
    const [isSaving, setIsSaving] = useState(false)
    const [isPreviewMode, setIsPreviewMode] = useState(false)
    const [category, setCategory] = useState<Category | null>(null)
    const [keywordInput, setKeywordInput] = useState('')

    useEffect(() => {
        fetchCategory()
    }, [categoryId])

    const fetchCategory = async () => {
        try {
            const token = localStorage.getItem('authToken')
            const response = await fetch(`/api/categories/${categoryId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            })

            if (response.ok) {
                const categoryData = await response.json()
                setCategory(categoryData)
            } else {
                toast({
                    title: 'Error',
                    description: 'Failed to fetch category',
                    variant: 'destructive',
                })
                router.push('/admin/categories')
            }
        } catch (error) {
            toast({
                title: 'Error',
                description: 'An error occurred while fetching category',
                variant: 'destructive',
            })
            router.push('/admin/categories')
        } finally {
            setIsLoading(false)
        }
    }

    const handleInputChange = (field: keyof Category, value: any) => {
        if (!category) return
        setCategory(prev => prev ? { ...prev, [field]: value } : null)
    }

    const handleAddKeyword = () => {
        if (!category || !keywordInput.trim() || category.keywords.includes(keywordInput.trim())) return
        setCategory(prev => prev ? {
            ...prev,
            keywords: [...prev.keywords, keywordInput.trim()]
        } : null)
        setKeywordInput('')
    }

    const handleRemoveKeyword = (keywordToRemove: string) => {
        if (!category) return
        setCategory(prev => prev ? {
            ...prev,
            keywords: prev.keywords.filter(keyword => keyword !== keywordToRemove)
        } : null)
    }

    const handleSave = async () => {
        if (!category) return

        setIsSaving(true)
        try {
            // Validate slug
            if (!validateSlug(category.slug)) {
                toast({
                    title: 'Invalid slug',
                    description: 'Please enter a valid URL-friendly slug',
                    variant: 'destructive',
                })
                return
            }

            const token = localStorage.getItem('authToken')

            const response = await fetch(`/api/categories/${category.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify(category),
            })

            if (response.ok) {
                toast({
                    title: 'Success',
                    description: 'Category updated successfully',
                })
                fetchCategory() // Refresh the data
            } else {
                const error = await response.json()
                toast({
                    title: 'Error',
                    description: error.error || 'Failed to update category',
                    variant: 'destructive',
                })
            }
        } catch (error) {
            toast({
                title: 'Error',
                description: 'An error occurred while updating category',
                variant: 'destructive',
            })
        } finally {
            setIsSaving(false)
        }
    }

    const handleDelete = async () => {
        if (!category || !confirm('Are you sure you want to delete this category? This action cannot be undone.')) return

        try {
            const token = localStorage.getItem('authToken')
            const response = await fetch(`/api/categories/${category.id}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            })

            if (response.ok) {
                toast({
                    title: 'Success',
                    description: 'Category deleted successfully',
                })
                router.push('/admin/categories')
            } else {
                const error = await response.json()
                toast({
                    title: 'Error',
                    description: error.error || 'Failed to delete category',
                    variant: 'destructive',
                })
            }
        } catch (error) {
            toast({
                title: 'Error',
                description: 'An error occurred while deleting category',
                variant: 'destructive',
            })
        }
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

    if (!category) {
        return (
            <div className="space-y-6">
                <div className="flex items-center gap-4">
                    <Link href="/admin/categories">
                        <Button variant="outline">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back
                        </Button>
                    </Link>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Category Not Found</h1>
                        <p className="text-gray-600">The requested category could not be found</p>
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
                    <h1 className="text-2xl font-bold">Preview: {category.name}</h1>
                </div>

                <Card>
                    <CardContent className="p-8">
                        <div className="space-y-4">
                            <h1 className="text-3xl font-bold">{category.name}</h1>
                            {category.description && (
                                <p className="text-lg text-gray-600">{category.description}</p>
                            )}
                            <div className="flex items-center gap-2">
                                {category.color && (
                                    <div
                                        className="w-6 h-6 rounded-full"
                                        style={{ backgroundColor: category.color }}
                                    ></div>
                                )}
                                <Badge variant="outline">{category.slug}</Badge>
                            </div>
                            {category.keywords.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                    {category.keywords.map(keyword => (
                                        <Badge key={keyword} variant="secondary">{keyword}</Badge>
                                    ))}
                                </div>
                            )}
                        </div>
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
                    <Link href="/admin/categories">
                        <Button variant="outline">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back
                        </Button>
                    </Link>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Edit Category</h1>
                        <p className="text-gray-600">Update blog category</p>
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
                            <CardTitle>Category Details</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <Label htmlFor="name">Name</Label>
                                <Input
                                    id="name"
                                    value={category.name}
                                    onChange={(e) => handleInputChange('name', e.target.value)}
                                    placeholder="Enter category name"
                                    required
                                />
                            </div>

                            <div>
                                <Label htmlFor="description">Description</Label>
                                <Textarea
                                    id="description"
                                    value={category.description || ''}
                                    onChange={(e) => handleInputChange('description', e.target.value)}
                                    placeholder="Brief description of the category"
                                    rows={3}
                                />
                            </div>

                            <div>
                                <Label htmlFor="color">Color</Label>
                                <div className="flex items-center gap-2">
                                    <Input
                                        id="color"
                                        type="color"
                                        value={category.color || '#000000'}
                                        onChange={(e) => handleInputChange('color', e.target.value)}
                                        className="w-16 h-10 p-1"
                                    />
                                    <Input
                                        value={category.color || ''}
                                        onChange={(e) => handleInputChange('color', e.target.value)}
                                        placeholder="#000000"
                                        className="flex-1"
                                    />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Sidebar */}
                <div className="space-y-6">
                    {/* Slug */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Slug</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <Label htmlFor="slug">Slug</Label>
                                <Input
                                    id="slug"
                                    value={category.slug}
                                    onChange={(e) => handleInputChange('slug', e.target.value)}
                                    placeholder="url-friendly-slug"
                                />
                                <p className="text-sm text-gray-500 mt-1">
                                    URL: /categories/{category.slug}
                                </p>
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
                                <Label htmlFor="metaTitle">Meta Title</Label>
                                <Input
                                    id="metaTitle"
                                    value={category.metaTitle || ''}
                                    onChange={(e) => handleInputChange('metaTitle', e.target.value)}
                                    placeholder="SEO title (optional)"
                                />
                            </div>

                            <div>
                                <Label htmlFor="metaDescription">Meta Description</Label>
                                <Textarea
                                    id="metaDescription"
                                    value={category.metaDescription || ''}
                                    onChange={(e) => handleInputChange('metaDescription', e.target.value)}
                                    placeholder="SEO description (optional)"
                                    rows={3}
                                />
                            </div>

                            <div>
                                <Label>Keywords</Label>
                                <div className="flex gap-2 mb-2">
                                    <Input
                                        value={keywordInput}
                                        onChange={(e) => setKeywordInput(e.target.value)}
                                        placeholder="Add keyword"
                                        onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddKeyword())}
                                    />
                                    <Button type="button" variant="outline" onClick={handleAddKeyword}>
                                        Add
                                    </Button>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {category.keywords.map(keyword => (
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