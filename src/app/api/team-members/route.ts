import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/auth'
import { generateUniqueSlug } from '@/lib/slug'

const teamMemberSchema = z.object({
  name: z.string().min(1),
  position: z.string(),
  bio: z.string(),
  imageUrl: z.string().optional().nullable(),
  expertise: z.array(z.string()),
  experience: z.string().optional().nullable(),
  education: z.string().optional().nullable(),
  linkedin: z.string().optional().nullable(),
  email: z.string().optional().nullable(),
  slug: z.string().optional(),
})

// GET /api/team-members - List all team members
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const search = searchParams.get('search') || ''

    const skip = (page - 1) * limit

    const where: any = {}

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { position: { contains: search, mode: 'insensitive' } },
        { bio: { contains: search, mode: 'insensitive' } },
        { expertise: { has: search } },
      ]
    }

    const [teamMembers, total] = await Promise.all([
      db.teamMember.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      db.teamMember.count({ where }),
    ])

    return NextResponse.json({
      teamMembers,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error('Error fetching team members:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST /api/team-members - Create new team member
export const POST = requireAuth(async (request: NextRequest, context: any, user: any) => {
  try {
    const body = await request.json()
    const data = teamMemberSchema.parse(body)

    // Generate slug if not provided
    let slug = data.slug
    if (!slug) {
      slug = await generateUniqueSlug(
        data.name,
        async (s) => !(await db.teamMember.findUnique({ where: { slug: s } }))
      )
    }

    const teamMember = await db.teamMember.create({
      data: {
        ...data,
        slug,
      },
    })

    return NextResponse.json(teamMember, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error creating team member:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
})