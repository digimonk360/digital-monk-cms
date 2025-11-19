import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/auth'
import { generateUniqueSlug } from '@/lib/slug'

const blogPostSchema = z.object({
  title: z.string().min(1),
  excerpt: z.string(),
  content: z.string(),
  categoryId: z.string(),
  tags: z.array(z.string()),
  imageUrl: z.string().optional().nullable(),
  readingTime: z.number().int().positive(),
  metaTitle: z.string().optional().nullable(),
  metaDescription: z.string().optional().nullable(),
  keywords: z.array(z.string()),
  featured: z.boolean(),
  status: z.enum(['draft', 'published']),
  slug: z.string().optional(),
})

// GET /api/blog-posts - List all blog posts
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const search = searchParams.get('search') || ''
    const status = searchParams.get('status')
    const category = searchParams.get('category')
    const featured = searchParams.get('featured')

    const skip = (page - 1) * limit

    const where: any = {}

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { excerpt: { contains: search, mode: 'insensitive' } },
        { content: { contains: search, mode: 'insensitive' } },
        { tags: { has: search } },
      ]
    }

    if (status) {
      where.status = status
    }

    if (category) {
      where.categoryId = category // Changed from where.category to where.categoryId
    }

    if (featured === 'true') {
      where.featured = true
    }

    const [posts, total] = await Promise.all([
      db.blogPost.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          category: true // Include category in the response
        }
      }),
      db.blogPost.count({ where }),
    ])

    return NextResponse.json({
      posts,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error('Error fetching blog posts:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST /api/blog-posts - Create new blog post
export const POST = requireAuth(async (request: NextRequest, context: any, user: any) => {
  try {
    const body = await request.json()
    const data = blogPostSchema.parse(body)

    // Generate slug if not provided
    let slug = data.slug
    if (!slug) {
      slug = await generateUniqueSlug(
        data.title,
        async (s) => !(await db.blogPost.findUnique({ where: { slug: s } }))
      )
    }

    const post = await db.blogPost.create({
      data: {
        ...data,
        slug,
        publishedAt: data.status === 'published' ? new Date() : null,
      },
      include: {
        category: true // Include category in the response
      }
    })

    return NextResponse.json(post, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error creating blog post:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
})