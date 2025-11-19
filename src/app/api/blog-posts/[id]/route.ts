import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/auth'
import { generateUniqueSlug } from '@/lib/slug'

const blogPostSchema = z.object({
  title: z.string().min(1).optional(),
  excerpt: z.string().optional(),
  content: z.string().optional(),
  categoryId: z.string().optional(),
  tags: z.array(z.string()).optional(),
  imageUrl: z.string().optional().nullable(),
  readingTime: z.number().int().positive().optional(),
  metaTitle: z.string().optional().nullable(),
  metaDescription: z.string().optional().nullable(),
  keywords: z.array(z.string()).optional(),
  featured: z.boolean().optional(),
  status: z.enum(['draft', 'published']).optional(),
  slug: z.string().optional(),
})

// GET /api/blog-posts/[id] - Get single blog post by ID or slug
// GET /api/blog-posts/[id] - Get single blog post by ID or slug
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params // Await the params

    // Try to find by ID first, then by slug
    let post = await db.blogPost.findUnique({
      where: { id },
      include: {
        category: true // Include category in the response
      }
    })

    if (!post) {
      post = await db.blogPost.findUnique({
        where: { slug: id },
        include: {
          category: true // Include category in the response
        }
      })
    }

    if (!post) {
      return NextResponse.json(
        { error: 'Blog post not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(post)
  } catch (error) {
    console.error('Error fetching blog post:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// PUT /api/blog-posts/[id] - Update blog post
export const PUT = requireAuth(async (
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }, // Await here
  user: any
) => {
  try {
    const { id } = await params // Await the params
    const body = await request.json()
    const data = blogPostSchema.parse(body)

    // Find the post
    let post = await db.blogPost.findUnique({
      where: { id },
      include: {
        category: true // Include category in the response
      }
    })

    if (!post) {
      post = await db.blogPost.findUnique({
        where: { slug: id },
        include: {
          category: true // Include category in the response
        }
      })
    }

    if (!post) {
      return NextResponse.json(
        { error: 'Blog post not found' },
        { status: 404 }
      )
    }

    // Generate new slug if title changed and slug not provided
    let slug = data.slug
    if (data.title && !slug && data.title !== post.title) {
      slug = await generateUniqueSlug(
        data.title,
        async (s) => !(await db.blogPost.findUnique({ 
          where: { slug: s, NOT: { id: post.id } }
        }))
      )
    }

    const updateData: any = { ...data }
    if (slug) {
      updateData.slug = slug
    }

    // Update publishedAt if status changed to published
    if (data.status === 'published' && post.status !== 'published') {
      updateData.publishedAt = new Date()
    }

    const updatedPost = await db.blogPost.update({
      where: { id: post.id },
      data: updateData,
      include: {
        category: true // Include category in the response
      }
    })

    return NextResponse.json(updatedPost)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error updating blog post:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
})

// DELETE /api/blog-posts/[id] - Delete blog post
export const DELETE = requireAuth(async (
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  user: any
) => {
  try {
    const { id } = await params // Await the params

    // Find the post
    let post = await db.blogPost.findUnique({
      where: { id },
    })

    if (!post) {
      post = await db.blogPost.findUnique({
        where: { slug: id },
      })
    }

    if (!post) {
      return NextResponse.json(
        { error: 'Blog post not found' },
        { status: 404 }
      )
    }

    await db.blogPost.delete({
      where: { id: post.id },
    })

    return NextResponse.json({ message: 'Blog post deleted successfully' })
  } catch (error) {
    console.error('Error deleting blog post:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
})