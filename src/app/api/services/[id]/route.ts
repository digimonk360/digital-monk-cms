import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/auth'
import { generateUniqueSlug } from '@/lib/slug'

const serviceSchema = z.object({
  title: z.string().min(1).optional(),
  shortDescription: z.string().optional(),
  description: z.string().optional(),
  icon: z.string().optional().nullable(),
  imageUrl: z.string().optional().nullable(),
  features: z.array(z.string()).optional(),
  pricingBasic: z.object({}).optional().nullable(),
  pricingStandard: z.object({}).optional().nullable(),
  pricingPremium: z.object({}).optional().nullable(),
  featured: z.boolean().optional(),
  slug: z.string().optional(),
})

// GET /api/services/[id] - Get single service by ID or slug
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params // Await the params

    // Try to find by ID first, then by slug
    let service = await db.service.findUnique({
      where: { id },
    })

    if (!service) {
      service = await db.service.findUnique({
        where: { slug: id },
      })
    }

    if (!service) {
      return NextResponse.json(
        { error: 'Service not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(service)
  } catch (error) {
    console.error('Error fetching service:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// PUT /api/services/[id] - Update service
export const PUT = requireAuth(async (
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }, // Await here
  user: any
) => {
  try {
    const { id } = await params // Await the params
    const body = await request.json()
    const data = serviceSchema.parse(body)

    // Find the service
    let service = await db.service.findUnique({
      where: { id },
    })

    if (!service) {
      service = await db.service.findUnique({
        where: { slug: id },
      })
    }

    if (!service) {
      return NextResponse.json(
        { error: 'Service not found' },
        { status: 404 }
      )
    }

    // Generate new slug if title changed and slug not provided
    let slug = data.slug
    if (data.title && !slug && data.title !== service.title) {
      slug = await generateUniqueSlug(
        data.title,
        async (s) => !(await db.service.findUnique({ 
          where: { slug: s, NOT: { id: service.id } }
        }))
      )
    }

    const updateData: any = { ...data }
    if (slug) {
      updateData.slug = slug
    }

    const updatedService = await db.service.update({
      where: { id: service.id },
      data: updateData,
    })

    return NextResponse.json(updatedService)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error updating service:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
})

// DELETE /api/services/[id] - Delete service
export const DELETE = requireAuth(async (
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }, // Await here
  user: any
) => {
  try {
    const { id } = await params // Await the params

    // Find the service
    let service = await db.service.findUnique({
      where: { id },
    })

    if (!service) {
      service = await db.service.findUnique({
        where: { slug: id },
      })
    }

    if (!service) {
      return NextResponse.json(
        { error: 'Service not found' },
        { status: 404 }
      )
    }

    await db.service.delete({
      where: { id: service.id },
    })

    return NextResponse.json({ message: 'Service deleted successfully' })
  } catch (error) {
    console.error('Error deleting service:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
})