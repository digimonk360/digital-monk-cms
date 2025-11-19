import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/auth'
import { generateUniqueSlug } from '@/lib/slug'

const categorySchema = z.object({
  name: z.string().min(1).optional(),
  slug: z.string().min(1).optional(),
  description: z.string().optional(),
  color: z.string().optional(),
  metaTitle: z.string().optional(),
  metaDescription: z.string().optional(),
  keywords: z.array(z.string()).optional(),
})

// GET /api/categories/[id] - Get single category by ID or slug
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // Try to find by ID first, then by slug
    let category = await db.category.findUnique({
      where: { id },
      include: {
        _count: {
          select: { blogPosts: true }
        }
      }
    })

    if (!category) {
      category = await db.category.findUnique({
        where: { slug: id },
        include: {
          _count: {
            select: { blogPosts: true }
          }
        }
      })
    }

    if (!category) {
      return NextResponse.json(
        { error: 'Category not found' },
        { status: 404 }
      )
    }

    // Add postCount to the category
    const categoryWithCount = {
      ...category,
      postCount: category._count.blogPosts
    }

    return NextResponse.json(categoryWithCount)
  } catch (error) {
    console.error('Error fetching category:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// PUT /api/categories/[id] - Update category
export const PUT = requireAuth(async (
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  user: any
) => {
  try {
    const { id } = await params
    const body = await request.json()
    const data = categorySchema.parse(body)

    // Find the category
    let category = await db.category.findUnique({
      where: { id },
    })

    if (!category) {
      category = await db.category.findUnique({
        where: { slug: id },
      })
    }

    if (!category) {
      return NextResponse.json(
        { error: 'Category not found' },
        { status: 404 }
      )
    }

    // Generate new slug if name changed and slug not provided
    let slug = data.slug
    if (data.name && !slug && data.name !== category.name) {
      slug = await generateUniqueSlug(
        data.name,
        async (s) => !(await db.category.findUnique({ 
          where: { slug: s, NOT: { id: category.id } }
        }))
      )
    }

    const updateData: any = { ...data }
    if (slug) {
      updateData.slug = slug
    }

    const updatedCategory = await db.category.update({
      where: { id: category.id },
      data: updateData,
    })

    return NextResponse.json(updatedCategory)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error updating category:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
})

// DELETE /api/categories/[id] - Delete category
export const DELETE = requireAuth(async (
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  user: any
) => {
  try {
    const { id } = await params

    // Find the category
    let category = await db.category.findUnique({
      where: { id },
    })

    if (!category) {
      category = await db.category.findUnique({
        where: { slug: id },
      })
    }

    if (!category) {
      return NextResponse.json(
        { error: 'Category not found' },
        { status: 404 }
      )
    }

    // Check if category has blog posts
    const postCount = await db.blogPost.count({
      where: { categoryId: category.id }
    })

    if (postCount > 0) {
      return NextResponse.json(
        { error: 'Cannot delete category with associated blog posts' },
        { status: 400 }
      )
    }

    await db.category.delete({
      where: { id: category.id },
    })

    return NextResponse.json({ message: 'Category deleted successfully' })
  } catch (error) {
    console.error('Error deleting category:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
})