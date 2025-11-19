import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/auth'
import { generateUniqueSlug } from '@/lib/slug'

const portfolioItemSchema = z.object({
  title: z.string().min(1).optional(),
  client: z.string().optional(),
  category: z.string().optional(),
  description: z.string().optional(),
  imageUrl: z.string().optional().nullable(),
  results: z.array(z.object({})).optional(),
  technologies: z.array(z.string()).optional(),
  duration: z.string().optional().nullable(),
  url: z.string().optional().nullable(),
  slug: z.string().optional(),
})

// GET /api/portfolio/[id] - Get single portfolio item by ID or slug
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params // Await the params

    // Try to find by ID first, then by slug
    let portfolioItem = await db.portfolioItem.findUnique({
      where: { id },
    })

    if (!portfolioItem) {
      portfolioItem = await db.portfolioItem.findUnique({
        where: { slug: id },
      })
    }

    if (!portfolioItem) {
      return NextResponse.json(
        { error: 'Portfolio item not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(portfolioItem)
  } catch (error) {
    console.error('Error fetching portfolio item:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// PUT /api/portfolio/[id] - Update portfolio item
export const PUT = requireAuth(async (
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }, // Await here
  user: any
) => {
  try {
    const { id } = await params // Await the params
    const body = await request.json()
    const data = portfolioItemSchema.parse(body)

    // Find the portfolio item
    let portfolioItem = await db.portfolioItem.findUnique({
      where: { id },
    })

    if (!portfolioItem) {
      portfolioItem = await db.portfolioItem.findUnique({
        where: { slug: id },
      })
    }

    if (!portfolioItem) {
      return NextResponse.json(
        { error: 'Portfolio item not found' },
        { status: 404 }
      )
    }

    // Generate new slug if title changed and slug not provided
    let slug = data.slug
    if (data.title && !slug && data.title !== portfolioItem.title) {
      slug = await generateUniqueSlug(
        data.title,
        async (s) => !(await db.portfolioItem.findUnique({ 
          where: { slug: s, NOT: { id: portfolioItem.id } }
        }))
      )
    }

    const updateData: any = { ...data }
    if (slug) {
      updateData.slug = slug
    }

    const updatedPortfolioItem = await db.portfolioItem.update({
      where: { id: portfolioItem.id },
      data: updateData,
    })

    return NextResponse.json(updatedPortfolioItem)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error updating portfolio item:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
})

// DELETE /api/portfolio/[id] - Delete portfolio item
export const DELETE = requireAuth(async (
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }, // Await here
  user: any
) => {
  try {
    const { id } = await params // Await the params

    // Find the portfolio item
    let portfolioItem = await db.portfolioItem.findUnique({
      where: { id },
    })

    if (!portfolioItem) {
      portfolioItem = await db.portfolioItem.findUnique({
        where: { slug: id },
      })
    }

    if (!portfolioItem) {
      return NextResponse.json(
        { error: 'Portfolio item not found' },
        { status: 404 }
      )
    }

    await db.portfolioItem.delete({
      where: { id: portfolioItem.id },
    })

    return NextResponse.json({ message: 'Portfolio item deleted successfully' })
  } catch (error) {
    console.error('Error deleting portfolio item:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
})