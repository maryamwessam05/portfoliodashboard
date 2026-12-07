import { supabase, BUCKET } from './supabase'
import { slugify } from './util'

const unwrap = ({ data, error }) => {
  if (error) throw error
  return data
}

export async function logActivity(entity_type, entity_id, action, summary) {
  const { data } = await supabase.auth.getUser()
  await supabase
    .from('activity_log')
    .insert({ admin_id: data.user?.id ?? null, entity_type, entity_id, action, summary })
    .then(({ error }) => error && console.warn('[activity]', error.message))
}

export async function getActivity(limit = 6) {
  return unwrap(
    await supabase
      .from('activity_log')
      .select('id, entity_type, action, summary, created_at')
      .order('created_at', { ascending: false })
      .limit(limit),
  )
}

export async function getCategories() {
  const rows = unwrap(
    await supabase
      .from('categories')
      .select('id, name, slug, description, template_key, display_order, project_categories ( project_id )')
      .order('display_order'),
  )
  return rows.map(({ project_categories, ...c }) => ({ ...c, count: project_categories?.length ?? 0 }))
}

export async function saveCategory(cat) {
  const row = {
    name: cat.name.trim(),
    slug: slugify(cat.slug || cat.name),
    description: cat.description?.trim() || null,
    template_key: cat.template_key || null,
    display_order: Number(cat.display_order) || 0,
  }
  if (cat.id) {
    unwrap(await supabase.from('categories').update(row).eq('id', cat.id))
    await logActivity('category', cat.id, 'updated', row.name)
    return cat.id
  }
  const created = unwrap(await supabase.from('categories').insert(row).select('id').single())
  await logActivity('category', created.id, 'created', row.name)
  return created.id
}

export async function deleteCategory(cat) {
  unwrap(await supabase.from('project_categories').delete().eq('category_id', cat.id))
  unwrap(await supabase.from('categories').delete().eq('id', cat.id))
  await logActivity('category', cat.id, 'deleted', cat.name)
}

export async function reorderCategories(ids) {
  await Promise.all(
    ids.map((id, i) => supabase.from('categories').update({ display_order: i + 1 }).eq('id', id)),
  )
}

export async function getTools() {
  return unwrap(await supabase.from('tools').select('id, name, type').order('name'))
}

const LIST_FIELDS = `
  id, title, slug, thumbnail_url, status, is_featured, featured_order, created_at, basics,
  project_categories ( is_primary, categories ( id, name, slug, template_key, display_order ) ),
  project_tools ( tools ( id, name ) )
`

function shape(p) {
  const cats = [...(p.project_categories ?? [])]
    .filter((pc) => pc.categories)
    .sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.categories.display_order - b.categories.display_order)
    .map((pc) => pc.categories)
  return {
    ...p,
    basics: p.basics ?? {},
    categories: cats,
    category: cats[0] ?? null,
    tools: (p.project_tools ?? []).map((t) => t.tools).filter(Boolean),
  }
}

export async function getProjects() {
  const rows = unwrap(await supabase.from('projects').select(LIST_FIELDS).order('created_at', { ascending: false }))
  return rows.map(shape)
}

export async function getProject(id) {
  const row = unwrap(
    await supabase
      .from('projects')
      .select(
        `*,
        project_categories ( is_primary, categories ( id, name, slug, template_key, display_order ) ),
        project_tools ( tools ( id, name ) ),
        project_images ( id, section_key, media_type, url, label, caption, sort_order ),
        testimonials ( id, quote, author_name, author_role, is_featured )`,
      )
      .eq('id', id)
      .maybeSingle(),
  )
  if (!row) return null
  const p = shape(row)
  p.images = [...(row.project_images ?? [])].sort((a, b) => a.sort_order - b.sort_order)
  p.testimonial = (row.testimonials ?? [])[0] ?? null
  return p
}

export async function slugTaken(slug, exceptId) {
  let q = supabase.from('projects').select('id').eq('slug', slug)
  if (exceptId) q = q.neq('id', exceptId)
  const rows = unwrap(await q)
  return rows.length > 0
}

export async function saveProject({ id, row, categoryId, toolIds, images, testimonial, wasPublished }) {
  let projectId = id
  if (projectId) {
    unwrap(await supabase.from('projects').update(row).eq('id', projectId))
  } else {
    const { data: auth } = await supabase.auth.getUser()
    const created = unwrap(
      await supabase.from('projects').insert({ ...row, created_by: auth.user?.id ?? null }).select('id').single(),
    )
    projectId = created.id
  }

  if (categoryId) {
    const links = unwrap(await supabase.from('project_categories').select('category_id, is_primary').eq('project_id', projectId))
    const has = links.find((l) => l.category_id === categoryId)
    const oldPrimary = links.filter((l) => l.is_primary && l.category_id !== categoryId)
    for (const l of oldPrimary) {
      unwrap(await supabase.from('project_categories').delete().eq('project_id', projectId).eq('category_id', l.category_id))
    }
    if (!has) {
      unwrap(await supabase.from('project_categories').insert({ project_id: projectId, category_id: categoryId, is_primary: true }))
    } else if (!has.is_primary) {
      unwrap(await supabase.from('project_categories').update({ is_primary: true }).eq('project_id', projectId).eq('category_id', categoryId))
    }
  }

  const currentTools = unwrap(await supabase.from('project_tools').select('tool_id').eq('project_id', projectId)).map((t) => t.tool_id)
  const addTools = toolIds.filter((t) => !currentTools.includes(t))
  const dropTools = currentTools.filter((t) => !toolIds.includes(t))
  if (dropTools.length) unwrap(await supabase.from('project_tools').delete().eq('project_id', projectId).in('tool_id', dropTools))
  if (addTools.length) unwrap(await supabase.from('project_tools').insert(addTools.map((tool_id) => ({ project_id: projectId, tool_id }))))

  const existing = unwrap(await supabase.from('project_images').select('id').eq('project_id', projectId)).map((r) => r.id)
  const keep = images.filter((im) => im.id && existing.includes(im.id))
  const drop = existing.filter((eid) => !images.some((im) => im.id === eid))
  if (drop.length) unwrap(await supabase.from('project_images').delete().in('id', drop))
  const order = {}
  const rowsFor = (im) => {
    order[im.section_key] = (order[im.section_key] ?? 0) + 1
    return {
      project_id: projectId,
      section_key: im.section_key,
      media_type: im.media_type || 'image',
      url: im.url,
      label: im.label || null,
      caption: im.caption || null,
      sort_order: order[im.section_key],
    }
  }
  const shaped = images.map((im) => ({ im, row: rowsFor(im) }))
  for (const { im, row: r } of shaped.filter(({ im }) => keep.includes(im))) {
    unwrap(await supabase.from('project_images').update(r).eq('id', im.id))
  }
  const fresh = shaped.filter(({ im }) => !keep.includes(im)).map(({ row: r }) => r)
  if (fresh.length) unwrap(await supabase.from('project_images').insert(fresh))

  if (testimonial) {
    const hasText = testimonial.quote?.trim() || testimonial.author_name?.trim()
    const role = [testimonial.role, testimonial.company].map((s) => s?.trim()).filter(Boolean).join(', ')
    const t = { project_id: projectId, quote: testimonial.quote?.trim() || null, author_name: testimonial.author_name?.trim() || null, author_role: role || null }
    if (testimonial.id && hasText) unwrap(await supabase.from('testimonials').update(t).eq('id', testimonial.id))
    else if (testimonial.id && !hasText) unwrap(await supabase.from('testimonials').delete().eq('id', testimonial.id))
    else if (hasText) unwrap(await supabase.from('testimonials').insert(t))
  }

  const action = !id ? 'created' : row.status === 'published' && !wasPublished ? 'published' : 'updated'
  await logActivity('project', projectId, action, row.title)
  return projectId
}

export async function setProjectFields(project, fields, action = 'updated') {
  unwrap(await supabase.from('projects').update(fields).eq('id', project.id))
  await logActivity('project', project.id, action, project.title)
}

export async function projectDeleteImpact(projectId) {
  const [imgs, tools, testis] = await Promise.all([
    supabase.from('project_images').select('id', { count: 'exact', head: true }).eq('project_id', projectId),
    supabase.from('project_tools').select('tool_id', { count: 'exact', head: true }).eq('project_id', projectId),
    supabase.from('testimonials').select('id', { count: 'exact', head: true }).eq('project_id', projectId),
  ])
  return { images: imgs.count ?? 0, tools: tools.count ?? 0, testimonials: testis.count ?? 0 }
}

export async function deleteProject(project) {
  unwrap(await supabase.from('project_images').delete().eq('project_id', project.id))
  unwrap(await supabase.from('project_tools').delete().eq('project_id', project.id))
  unwrap(await supabase.from('project_categories').delete().eq('project_id', project.id))
  unwrap(await supabase.from('testimonials').update({ project_id: null }).eq('project_id', project.id))
  unwrap(await supabase.from('projects').delete().eq('id', project.id))
  await logActivity('project', project.id, 'deleted', project.title)
}

export async function getMessages() {
  return unwrap(
    await supabase
      .from('contact_messages')
      .select('id, name, email, message, status, created_at, service_id, services ( id, name )')
      .order('created_at', { ascending: false }),
  )
}

export async function setMessageStatus(msg, status) {
  unwrap(await supabase.from('contact_messages').update({ status }).eq('id', msg.id))
}

export async function deleteMessage(msg) {
  unwrap(await supabase.from('contact_messages').delete().eq('id', msg.id))
  await logActivity('message', msg.id, 'deleted', `${msg.name}'s message`)
}

export async function getServices() {
  return unwrap(await supabase.from('services').select('id, name').order('sort_order'))
}

export async function getSettings() {
  const rows = unwrap(await supabase.from('site_settings').select('*').limit(1))
  return rows[0] ?? null
}

export async function updateSettings(id, fields) {
  unwrap(await supabase.from('site_settings').update(fields).eq('id', id))
  await logActivity('settings', id, 'updated', 'Site settings')
}

export async function getCounts() {
  const [testimonials, posts] = await Promise.all([
    supabase.from('testimonials').select('id', { count: 'exact', head: true }),
    supabase.from('posts').select('id', { count: 'exact', head: true }),
  ])
  return { testimonials: testimonials.count ?? 0, posts: posts.count ?? 0 }
}

export async function uploadMedia(file, folder = 'uploads') {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'bin'
  const base = slugify(file.name.replace(/\.[^.]+$/, '')) || 'file'
  const path = `${slugify(folder) || 'uploads'}/${base}-${Date.now().toString(36)}.${ext}`
  unwrap(await supabase.storage.from(BUCKET).upload(path, file, { cacheControl: '31536000', upsert: false }))
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
}

export async function getToolsWithUsage() {
  const rows = unwrap(await supabase.from('tools').select('id, name, type, icon_url, project_tools ( project_id )').order('name'))
  return rows.map(({ project_tools, ...t }) => ({ ...t, count: project_tools?.length ?? 0 }))
}

export async function saveTool(tool) {
  const row = { name: tool.name.trim(), type: tool.type || 'other', icon_url: tool.icon_url || null }
  if (tool.id) {
    unwrap(await supabase.from('tools').update(row).eq('id', tool.id))
    await logActivity('tool', tool.id, 'updated', row.name)
    return tool.id
  }
  const created = unwrap(await supabase.from('tools').insert(row).select('id').single())
  await logActivity('tool', created.id, 'created', row.name)
  return created.id
}

export async function deleteTool(tool) {
  unwrap(await supabase.from('project_tools').delete().eq('tool_id', tool.id))
  unwrap(await supabase.from('tools').delete().eq('id', tool.id))
  await logActivity('tool', tool.id, 'deleted', tool.name)
}

export async function getServicesFull() {
  return unwrap(await supabase.from('services').select('*').order('sort_order'))
}

export async function saveService(s) {
  const row = {
    name: s.name.trim(),
    slug: slugify(s.slug || s.name),
    description: s.description?.trim() || null,
    what_you_get: (s.what_you_get ?? []).map((x) => x.trim()).filter(Boolean),
    preview_images: [0, 1, 2].map((i) => s.preview_images?.[i] || null),
    see_all_link: s.see_all_link?.trim() || null,
    sort_order: Number(s.sort_order) || 0,
  }
  if (s.id) {
    unwrap(await supabase.from('services').update(row).eq('id', s.id))
    await logActivity('service', s.id, 'updated', row.name)
    return s.id
  }
  const created = unwrap(await supabase.from('services').insert(row).select('id').single())
  await logActivity('service', created.id, 'created', row.name)
  return created.id
}

export async function deleteService(s) {
  unwrap(await supabase.from('contact_messages').update({ service_id: null }).eq('service_id', s.id))
  unwrap(await supabase.from('services').delete().eq('id', s.id))
  await logActivity('service', s.id, 'deleted', s.name)
}

export async function reorderRows(table, ids) {
  await Promise.all(ids.map((id, i) => supabase.from(table).update({ sort_order: i + 1 }).eq('id', id)))
}

export async function getPosts() {
  return unwrap(await supabase.from('posts').select('*').order('published_at', { ascending: false, nullsFirst: true }))
}

export async function savePost(p, wasPublished) {
  const row = {
    title: p.title.trim(),
    slug: slugify(p.slug || p.title),
    excerpt: p.excerpt?.trim() || null,
    body: p.body ?? '',
    cover_url: p.cover_url || null,
    status: p.status,
    published_at: p.published_at || (p.status === 'published' ? new Date().toISOString() : null),
  }
  let id = p.id
  if (id) unwrap(await supabase.from('posts').update(row).eq('id', id))
  else {
    const { data: auth } = await supabase.auth.getUser()
    id = unwrap(await supabase.from('posts').insert({ ...row, author_id: auth.user?.id ?? null }).select('id').single()).id
  }
  await logActivity('post', id, !p.id ? 'created' : row.status === 'published' && !wasPublished ? 'published' : 'updated', row.title)
  return id
}

export async function deletePost(p) {
  unwrap(await supabase.from('posts').delete().eq('id', p.id))
  await logActivity('post', p.id, 'deleted', p.title)
}

export async function getTestimonials() {
  return unwrap(
    await supabase
      .from('testimonials')
      .select('id, quote, author_name, author_role, is_featured, project_id, projects ( id, title, thumbnail_url )')
      .order('is_featured', { ascending: false }),
  )
}

export async function saveTestimonial(t) {
  const row = {
    quote: t.quote?.trim() || null,
    author_name: t.author_name?.trim() || null,
    author_role: t.author_role?.trim() || null,
    project_id: t.project_id || null,
    is_featured: Boolean(t.is_featured),
  }
  const label = `${row.author_name ?? 'Testimonial'}'s testimonial`
  if (t.id) {
    unwrap(await supabase.from('testimonials').update(row).eq('id', t.id))
    await logActivity('testimonial', t.id, 'updated', label)
    return t.id
  }
  const created = unwrap(await supabase.from('testimonials').insert(row).select('id').single())
  await logActivity('testimonial', created.id, 'created', label)
  return created.id
}

export async function deleteTestimonial(t) {
  unwrap(await supabase.from('testimonials').delete().eq('id', t.id))
  await logActivity('testimonial', t.id, 'deleted', `${t.author_name ?? 'A'}'s testimonial`)
}

export async function getContentRows() {
  return unwrap(await supabase.from('content').select('*').order('page').order('sort_order'))
}

export async function saveContentRow(row) {
  const { data: auth } = await supabase.auth.getUser()
  unwrap(
    await supabase
      .from('content')
      .update({ text_value: row.text_value, json_value: row.json_value, updated_at: new Date().toISOString(), updated_by: auth.user?.id ?? null })
      .eq('id', row.id),
  )
  await logActivity('content', null, 'updated', row.label || row.id)
}

export async function getActivityPage({ from = 0, size = 20, entity = '', action = '' }) {
  let q = supabase
    .from('activity_log')
    .select('id, entity_type, entity_id, action, summary, created_at', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, from + size - 1)
  if (entity) q = q.eq('entity_type', entity)
  if (action) q = q.eq('action', action)
  const { data, error, count } = await q
  if (error) throw error
  return { rows: data, count: count ?? 0 }
}
