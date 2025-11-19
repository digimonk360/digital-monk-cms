import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/auth'
import { generateUniqueSlug } from '@/lib/slug'

const portfolioItemSchema = z.object({
  title: z.string().min(1),
  client: z.string(),
  category: z.string(),
  description: z.string(),
  imageUrl: z.string().optional().nullable(),
  results: z.array(z.object({})),
  technologies: z.array(z.string()),
  duration: z.string().optional().nullable(),
  url: z.string().optional().nullable(),
  slug: z.string().optional(),
})

// GET /api/portfolio - List all portfolio items
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const search = searchParams.get('search') || ''
    const category = searchParams.get('category')

    const skip = (page - 1) * limit

    const where: any = {}

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { client: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { technologies: { has: search } },
      ]
    }

    if (category) {
      where.category = category
    }

    const [portfolioItems, total] = await Promise.all([
      db.portfolioItem.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      db.portfolioItem.count({ where }),
    ])

    return NextResponse.json({
      portfolioItems,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error('Error fetching portfolio items:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST /api/portfolio - Create new portfolio item
export const POST = requireAuth(async (request: NextRequest, context: any, user: any) => {
  try {
    const body = await request.json()
    const data = portfolioItemSchema.parse(body)

    // Generate slug if not provided
    let slug = data.slug
    if (!slug) {
      slug = await generateUniqueSlug(
        data.title,
        async (s) => !(await db.portfolioItem.findUnique({ where: { slug: s } }))
      )
    }

    const portfolioItem = await db.portfolioItem.create({
      data: {
        ...data,
        slug,
      },
    })

    return NextResponse.json(portfolioItem, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error creating portfolio item:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
})