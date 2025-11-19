import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/auth'
import { generateUniqueSlug } from '@/lib/slug'

const teamMemberSchema = z.object({
  name: z.string().min(1).optional(),
  position: z.string().optional(),
  bio: z.string().optional(),
  imageUrl: z.string().optional().nullable(),
  expertise: z.array(z.string()).optional(),
  experience: z.string().optional().nullable(),
  education: z.string().optional().nullable(),
  linkedin: z.string().optional().nullable(),
  email: z.string().optional().nullable(),
  slug: z.string().optional(),
})

// GET /api/team-members/[id] - Get single team member by ID or slug
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params // Await the params

    // Try to find by ID first, then by slug
    let teamMember = await db.teamMember.findUnique({
      where: { id },
    })

    if (!teamMember) {
      teamMember = await db.teamMember.findUnique({
        where: { slug: id },
      })
    }

    if (!teamMember) {
      return NextResponse.json(
        { error: 'Team member not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(teamMember)
  } catch (error) {
    console.error('Error fetching team member:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// PUT /api/team-members/[id] - Update team member
export const PUT = requireAuth(async (
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }, // Await here
  user: any
) => {
  try {
    const { id } = await params // Await the params
    const body = await request.json()
    const data = teamMemberSchema.parse(body)

    // Find the team member
    let teamMember = await db.teamMember.findUnique({
      where: { id },
    })

    if (!teamMember) {
      teamMember = await db.teamMember.findUnique({
        where: { slug: id },
      })
    }

    if (!teamMember) {
      return NextResponse.json(
        { error: 'Team member not found' },
        { status: 404 }
      )
    }

    // Generate new slug if name changed and slug not provided
    let slug = data.slug
    if (data.name && !slug && data.name !== teamMember.name) {
      slug = await generateUniqueSlug(
        data.name,
        async (s) => !(await db.teamMember.findUnique({ 
          where: { slug: s, NOT: { id: teamMember.id } }
        }))
      )
    }

    const updateData: any = { ...data }
    if (slug) {
      updateData.slug = slug
    }

    const updatedTeamMember = await db.teamMember.update({
      where: { id: teamMember.id },
      data: updateData,
    })

    return NextResponse.json(updatedTeamMember)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error updating team member:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
})

// DELETE /api/team-members/[id] - Delete team member
export const DELETE = requireAuth(async (
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }, // Await here
  user: any
) => {
  try {
    const { id } = await params // Await the params

    // Find the team member
    let teamMember = await db.teamMember.findUnique({
      where: { id },
    })

    if (!teamMember) {
      teamMember = await db.teamMember.findUnique({
        where: { slug: id },
      })
    }

    if (!teamMember) {
      return NextResponse.json(
        { error: 'Team member not found' },
        { status: 404 }
      )
    }

    await db.teamMember.delete({
      where: { id: teamMember.id },
    })

    return NextResponse.json({ message: 'Team member deleted successfully' })
  } catch (error) {
    console.error('Error deleting team member:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
})