import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/auth'
import { generateUniqueSlug } from '@/lib/slug'

const serviceSchema = z.object({
  title: z.string().min(1),
  shortDescription: z.string(),
  description: z.string(),
  icon: z.string().optional().nullable(),
  imageUrl: z.string().optional().nullable(),
  features: z.array(z.string()),
  pricingBasic: z.any().nullish(), // ✅ Fixed: z.record(z.any()) → z.any()
  pricingStandard: z.any().nullish(), // ✅ Fixed
  pricingPremium: z.any().nullish(), // ✅ Fixed
  featured: z.boolean(),
  slug: z.string().optional(),
})

// GET /api/services - List all services
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const search = searchParams.get('search') || ''
    const featured = searchParams.get('featured')

    const skip = (page - 1) * limit

    const where: any = {}

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { shortDescription: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { features: { has: search } },
      ]
    }

    if (featured === 'true') {
      where.featured = true
    }

    const [services, total] = await Promise.all([
      db.service.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      db.service.count({ where }),
    ])

    return NextResponse.json({
      services,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error('Error fetching services:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST /api/services - Create new service
export const POST = requireAuth(async (request: NextRequest, context: any, user: any) => {
  try {
    const body = await request.json()
    const data = serviceSchema.parse(body)

    // Generate slug if not provided
    let slug = data.slug
    if (!slug) {
      slug = await generateUniqueSlug(
        data.title,
        async (s) => !(await db.service.findUnique({ where: { slug: s } }))
      )
    }

    // ✅ Clean null JSON fields to undefined
    const cleanData = {
      ...data,
      pricingBasic: data.pricingBasic ?? undefined,
      pricingStandard: data.pricingStandard ?? undefined,
      pricingPremium: data.pricingPremium ?? undefined,
    }

    const service = await db.service.create({
      data: {
        ...data,
        slug,
      },
    })

    return NextResponse.json(service, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error creating service:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
})