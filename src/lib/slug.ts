export function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '') // Remove special characters
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single hyphen
    .trim()
}

export function validateSlug(slug: string): boolean {
  // Slug should be URL-friendly
  const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
  return slugRegex.test(slug) && slug.length > 0
}

export async function generateUniqueSlug(
  baseText: string, 
  checkUniqueness: (slug: string) => Promise<boolean>,
  maxAttempts = 100
): Promise<string> {
  let slug = generateSlug(baseText)
  let attempt = 0
  
  while (attempt < maxAttempts) {
    const isUnique = await checkUniqueness(slug)
    
    if (isUnique) {
      return slug
    }
    
    attempt++
    if (attempt === 1) {
      slug = `${slug}-2`
    } else {
      slug = slug.replace(/-\d+$/, `-${attempt + 1}`)
    }
  }
  
  throw new Error(`Could not generate unique slug for: ${baseText}`)
}

export function slugToTitle(slug: string): string {
  return slug
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}