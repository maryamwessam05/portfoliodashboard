
export const TEMPLATE_FIELD = {
  ux: 'ux_template',
  game: 'game_template',
  branding: 'branding_template',
  motion: 'motion_template',
  research: 'research_template',
  coding: 'coding_template',
  '3d': 'three_d_template',
}

export const TEMPLATE_NAMES = {
  branding: 'Branding Case Study',
  ux: 'UX Case Study',
  motion: 'Motion Case Study',
  research: 'Research Case Study',
  game: 'Game UI/UX Case Study',
  coding: 'Development Case Study',
  '3d': '3D Case Study',
}

const NAME_BY_CATEGORY = {
  'graphic-design': 'Graphic Design Case Study',
  'xr-interaction-design': 'XR Case Study',
}

export const templateName = (key, categorySlug) =>
  NAME_BY_CATEGORY[categorySlug] ?? TEMPLATE_NAMES[key] ?? 'Case Study'

const testimonial = { id: 'testimonial', title: 'Testimonial', fields: [{ type: 'testimonial' }] }

const UX_PROCESS = [
  {
    id: 'context',
    title: 'Context',
    fields: [
      { type: 'text', key: 'context_headline', label: 'Headline' },
      { type: 'textarea', key: 'context_body', label: 'Body' },
      {
        type: 'cards',
        key: 'context_cards',
        label: 'Context cards',
        count: 3,
        fields: [
          { key: 'title', label: 'Title' },
          { key: 'subtitle', label: 'Subtitle' },
          { key: 'body', label: 'Body', multiline: true },
        ],
      },
    ],
  },
  {
    id: 'problem',
    title: 'Problem',
    fields: [
      { type: 'slots', items: [{ key: 'problem_image', label: 'Problem image' }] },
      { type: 'text', key: 'problem_headline', label: 'Headline' },
      {
        type: 'cards',
        key: 'problem_cards',
        label: 'Problem cards',
        count: 2,
        fields: [
          { key: 'title', label: 'Title' },
          { key: 'body', label: 'Body', multiline: true },
        ],
      },
    ],
  },
  {
    id: 'behavior',
    title: 'User behavior',
    fields: [
      { type: 'text', key: 'behavior_headline', label: 'Headline' },
      { type: 'textarea', key: 'behavior_body', label: 'Body' },
      {
        type: 'cards',
        key: 'behavior_personas',
        label: 'Personas',
        count: 2,
        fields: [
          { key: 'title', label: 'Persona' },
          { key: 'goals', label: 'Goals', list: 2 },
          { key: 'pain_points', label: 'Pain points', list: 2 },
        ],
      },
      { type: 'textarea', key: 'behavior_takeaway', label: 'Research takeaway', rows: 2 },
    ],
  },
  {
    id: 'journey',
    title: 'User journey',
    fields: [
      { type: 'text', key: 'journey_headline', label: 'Headline' },
      { type: 'textarea', key: 'journey_body', label: 'Body' },
      {
        type: 'cards',
        key: 'journey_steps',
        label: 'Steps',
        count: 4,
        fields: [
          { key: 'number', label: 'Number' },
          { key: 'title', label: 'Title' },
          { key: 'body', label: 'Body', multiline: true },
        ],
      },
    ],
  },
]

const designSystem = (extraSlots, imagesKey) => ({
  id: 'design',
  title: 'Design system',
  fields: [
    { type: 'palette', key: 'design_palette', max: 8 },
    { type: 'fonts', key: 'design_fonts', max: 3 },
    { type: 'slots', items: extraSlots },
    { type: 'images', section: imagesKey, max: 12, label: 'Extra design images' },
  ],
})

const walkthrough = (withVariant) => ({
  id: 'walkthrough',
  title: 'Walkthrough',
  fields: [
    { type: 'slots', items: [{ key: 'walkthrough_video', label: 'Walkthrough video', video: true }] },
    ...(withVariant
      ? [{ type: 'select', key: 'walkthrough_variant', label: 'Frame', options: [['website', 'Website'], ['phone', 'Phone']] }]
      : []),
    { type: 'images', section: 'walkthrough', max: 6, label: 'Extra clips', video: true },
  ],
})

export const TEMPLATES = {
  branding: [
    {
      id: 'brief',
      title: 'Brief & audience',
      fields: [
        { type: 'textarea', key: 'brief_body', label: 'First paragraph', placeholder: 'Write the section content…', rows: 5 },
        { type: 'textarea', key: 'brief_note', label: 'Second paragraph', placeholder: 'Second paragraph', rows: 3 },
      ],
    },
    {
      id: 'concept',
      title: 'Concept',
      fields: [
        { type: 'textarea', key: 'concept_body', label: 'Body', placeholder: 'Write the section content…', rows: 5 },
        { type: 'images', section: 'concept', also: ['visual_style'], max: 6, caption: true, divider: true },
      ],
    },
    {
      id: 'logo_experiments',
      title: 'Logo experiments · happy accidents',
      fields: [{ type: 'images', section: 'logo_experiments', max: 3, caption: true }],
    },
    {
      id: 'logo',
      title: 'Logo system',
      fields: [
        {
          type: 'slots',
          items: [
            { key: 'logo_primary_mark', label: 'Primary mark' },
            { key: 'logo_variations', label: 'Logo variations' },
            { key: 'logo_color_variations', label: 'Color variations' },
            { key: 'logo_clear_space', label: 'Clear space' },
          ],
        },
      ],
    },
    {
      id: 'palette',
      title: 'Colour & type',
      fields: [
        { type: 'palette', key: 'palette', max: 8 },
        { type: 'fonts', key: 'fonts', max: 2 },
      ],
    },
    {
      id: 'out_in_the_world',
      title: 'Out in the world',
      fields: [{ type: 'groups', section: 'out_in_the_world', groups: ['Packaging', 'Stationery', 'Social', 'Product'], max: 3 }],
    },
    {
      id: 'made_to_live',
      title: 'Made to live in the real world',
      fields: [{ type: 'images', section: 'made_to_live', also: ['gallery'], max: 8, caption: true }],
    },
    {
      id: 'patterns',
      title: 'Patterns & assets',
      fields: [
        {
          type: 'slots',
          items: [
            { key: 'pattern_1', label: 'Pattern 1' },
            { key: 'pattern_2', label: 'Pattern 2' },
            { key: 'mascot', label: 'Mascot' },
            { key: 'illustrations', label: 'Illustrations' },
          ],
        },
      ],
    },
    testimonial,
  ],

  motion: [
    {
      id: 'brief',
      title: 'Brief & audience',
      fields: [
        { type: 'textarea', key: 'brief_body', label: 'First paragraph', placeholder: 'Write the section content…', rows: 5 },
        { type: 'textarea', key: 'brief_note', label: 'Second paragraph', placeholder: 'Second paragraph', rows: 3 },
      ],
    },
    {
      id: 'concept',
      title: 'Concept',
      fields: [
        { type: 'textarea', key: 'concept_body', label: 'Body', placeholder: 'Write the section content…', rows: 5 },
        { type: 'single', key: 'concept_image', divider: true },
      ],
    },
    testimonial,
  ],

  ux: [
    ...UX_PROCESS,
    designSystem(
      [
        { key: 'components_image', label: 'Components' },
        { key: 'spacing_image', label: 'Spacing scale' },
      ],
      'ui',
    ),
    { id: 'screens', title: 'Final app screens', fields: [{ type: 'images', section: 'screens', also: ['mockups'], max: 40 }] },
    { id: 'web', title: 'Final web screens', fields: [{ type: 'images', section: 'final_web_screens', also: ['website'], max: 20 }] },
    walkthrough(true),
    testimonial,
  ],

  game: [
    ...UX_PROCESS,
    designSystem(
      [
        { key: 'iconography_image', label: 'Iconography' },
        { key: 'character_set_image', label: 'Character set' },
      ],
      'characters',
    ),
    { id: 'screens', title: 'Final screens', fields: [{ type: 'images', section: 'screens', max: 30 }] },
    walkthrough(false),
    {
      id: 'testing',
      title: 'Testing & changes',
      fields: [
        { type: 'textarea', key: 'testing_body', label: 'Body' },
        {
          type: 'cards',
          key: 'testing_cards',
          label: 'Before / after',
          count: 2,
          fields: [
            { key: 'image', label: 'Image', image: true },
            { key: 'label', label: 'Label' },
          ],
        },
      ],
    },
    { id: 'outcome', title: 'Outcome & reflection', fields: [{ type: 'textarea', key: 'outcome_body', label: 'Body' }] },
    {
      id: 'game-context',
      title: 'Game context',
      fields: [
        { type: 'textarea', key: 'game_context_body', label: 'Body' },
        {
          type: 'slots',
          items: [
            { key: 'game_context_tablet_image', label: 'On a tablet' },
            { key: 'game_context_phone_image', label: 'On a phone' },
          ],
        },
      ],
    },
    {
      id: 'hud',
      title: 'HUD & menus',
      fields: [
        { type: 'textarea', key: 'hud_body', label: 'Body' },
        {
          type: 'slots',
          items: [
            { key: 'hud_image', label: 'HUD' },
            { key: 'menu_breakdown_image', label: 'Menu breakdown' },
          ],
        },
      ],
    },
    testimonial,
  ],

  research: [
    { id: 'objective', title: 'Research objective', fields: [{ type: 'textarea', key: 'objective_body', label: 'Body' }] },
    {
      id: 'methodology',
      title: 'Research methodology',
      fields: [
        { type: 'textarea', key: 'methodology_body', label: 'Body' },
        {
          type: 'cards',
          key: 'methods',
          label: 'Methods',
          count: 4,
          fields: [
            { key: 'label', label: 'Label' },
            { key: 'title', label: 'Title' },
            { key: 'body', label: 'Body', multiline: true },
          ],
        },
      ],
    },
    {
      id: 'evidence',
      title: 'Interface evidence',
      fields: [
        {
          type: 'cards',
          key: 'evidence_images',
          label: 'Evidence',
          count: 3,
          fields: [
            { key: 'url', label: 'Image', image: true },
            { key: 'label', label: 'Label' },
          ],
        },
      ],
    },
    { id: 'synthesis', title: 'Synthesis', fields: [{ type: 'textarea', key: 'synthesis_body', label: 'Body' }] },
    {
      id: 'findings',
      title: 'What we learned',
      fields: [
        {
          type: 'cards',
          key: 'findings',
          label: 'Findings',
          count: 4,
          fields: [
            { key: 'number', label: 'Number' },
            { key: 'title', label: 'Title' },
            { key: 'body', label: 'Body', multiline: true },
          ],
        },
      ],
    },
    { id: 'implications', title: 'Implications', fields: [{ type: 'textarea', key: 'implications_body', label: 'Body' }] },
    { id: 'limits', title: 'Limits & reflection', fields: [{ type: 'textarea', key: 'limits_body', label: 'Body' }] },
    testimonial,
  ],

  coding: [
    { id: 'concept', title: 'Concept', fields: [{ type: 'textarea', key: 'concept_body', label: 'Body' }] },
    {
      id: 'built_with',
      title: 'Built with',
      fields: [
        {
          type: 'cards',
          key: 'built_with',
          label: 'Tools',
          count: 6,
          fields: [
            { key: 'tool', label: 'Tool' },
            { key: 'note', label: 'What it did', multiline: true },
          ],
        },
      ],
    },
    {
      id: 'connected',
      title: 'How the dashboard and the website are connected',
      fields: [
        { type: 'textarea', key: 'connected_body', label: 'Intro' },
        {
          type: 'cards',
          key: 'connected_steps',
          label: 'Steps',
          count: 5,
          fields: [
            { key: 'number', label: 'Number' },
            { key: 'title', label: 'Title' },
            { key: 'body', label: 'Body', multiline: true },
          ],
        },
      ],
    },
    {
      id: 'site_in_use',
      title: 'The site in use',
      fields: [
        {
          type: 'slots',
          items: [
            { key: 'dashboard_screen_image', label: 'Dashboard screen' },
            { key: 'website_screen_image', label: 'Website screen' },
            { key: 'site_in_use_image', label: 'Site in use' },
          ],
        },
      ],
    },
    { id: 'web', title: 'Final web screens', fields: [{ type: 'images', section: 'final_web_screens', also: ['website'], max: 20 }] },
    { id: 'screens', title: 'Final app screens', fields: [{ type: 'images', section: 'screens', max: 30 }] },
    testimonial,
  ],

  '3d': [
    { id: 'concept', title: 'Concept', fields: [{ type: 'textarea', key: 'concept_body', label: 'Body' }] },
    {
      id: 'turntable',
      title: 'Modeling · turntable',
      fields: [
        {
          type: 'slots',
          items: [
            { key: 'front_image', label: 'Front' },
            { key: 'side_image', label: 'Side' },
            { key: 'top_image', label: 'Top' },
            { key: 'wireframe_image', label: 'Wireframe' },
            { key: 'material_image', label: 'Material view' },
          ],
        },
        { type: 'images', section: 'model', max: 8, label: 'More model views' },
      ],
    },
    testimonial,
  ],
}

const filled = (v) => (Array.isArray(v) ? v.some(filled) : v && typeof v === 'object' ? Object.values(v).some(filled) : Boolean(String(v ?? '').trim()))

export function sectionDone(section, { data, images, testimonial: t }) {
  return section.fields.some((f) => {
    switch (f.type) {
      case 'testimonial':
        return Boolean(t?.quote?.trim())
      case 'images':
      case 'groups':
        return images.some((im) => [f.section, ...(f.also ?? [])].includes(im.section_key) && im.url)
      case 'slots':
        return f.items.some((it) => filled(data[it.key]))
      case 'single':
        return filled(data[f.key])
      default:
        return filled(data[f.key])
    }
  })
}

export function managedImageKeys(templateKey) {
  const keys = new Set()
  for (const s of TEMPLATES[templateKey] ?? []) {
    for (const f of s.fields) {
      if (f.type === 'images' || f.type === 'groups') {
        keys.add(f.section)
        f.also?.forEach((k) => keys.add(k))
      }
    }
  }
  return keys
}

const KEYS = {
  ux_template: ['context_headline', 'context_body', 'context_cards', 'problem_image', 'problem_headline', 'problem_cards', 'behavior_headline', 'behavior_body', 'behavior_personas', 'behavior_takeaway', 'journey_headline', 'journey_body', 'journey_steps', 'design_palette', 'design_fonts', 'components_image', 'spacing_image', 'walkthrough_video', 'walkthrough_variant', 'hidden_sections'],
  game_template: ['context_headline', 'context_body', 'context_cards', 'problem_image', 'problem_headline', 'problem_cards', 'behavior_headline', 'behavior_body', 'behavior_personas', 'behavior_takeaway', 'journey_headline', 'journey_body', 'journey_steps', 'design_palette', 'design_fonts', 'iconography_image', 'character_set_image', 'walkthrough_video', 'testing_body', 'testing_cards', 'outcome_body', 'game_context_body', 'game_context_tablet_image', 'game_context_phone_image', 'hud_body', 'hud_image', 'menu_breakdown_image', 'hidden_sections'],
  branding_template: ['brief_body', 'brief_note', 'concept_body', 'palette', 'fonts', 'logo_primary_mark', 'logo_variations', 'logo_color_variations', 'logo_clear_space', 'pattern_1', 'pattern_2', 'mascot', 'illustrations', 'hidden_sections'],
  motion_template: ['brief_body', 'brief_note', 'concept_body', 'concept_image', 'hidden_sections'],
  research_template: ['objective_body', 'methodology_body', 'methods', 'evidence_images', 'synthesis_body', 'findings', 'implications_body', 'limits_body', 'hidden_sections'],
  coding_template: ['concept_body', 'built_with', 'connected_body', 'connected_steps', 'dashboard_screen_image', 'website_screen_image', 'site_in_use_image', 'hidden_sections'],
  three_d_template: ['concept_body', 'front_image', 'side_image', 'top_image', 'wireframe_image', 'material_image', 'hidden_sections'],
}

const LIST_KEYS = new Set([
  'context_cards', 'problem_cards', 'behavior_personas', 'journey_steps', 'design_palette', 'design_fonts',
  'testing_cards', 'palette', 'fonts', 'methods', 'evidence_images', 'findings', 'built_with', 'connected_steps',
])

const BASICS_DEFAULTS = {
  description: null,
  tagline: null,
  cover_url: null,
  cover_type: 'image',
  client: null,
  role: null,
  year: null,
  duration: null,
  repo_url: null,
  is_live: false,
  live_url: null,
}

const blank = (v) => v === null || v === undefined || (typeof v === 'string' && !v.trim())
const filledObject = (o) =>
  o && typeof o === 'object' && Object.values(o).some((v) => (Array.isArray(v) ? v.some((x) => !blank(x)) : !blank(v)))

export function cleanBasics(b = {}) {
  const out = {}
  for (const [k, d] of Object.entries(BASICS_DEFAULTS)) {
    const v = b[k]
    out[k] = k === 'is_live' ? Boolean(v) : blank(v) ? d : typeof v === 'string' ? v.trim() : v
  }
  return out
}

export function cleanTemplate(field, data = {}) {
  const out = {}
  for (const k of KEYS[field] ?? []) {
    const v = data[k]
    if (k === 'hidden_sections') out[k] = Array.isArray(v) ? v : []
    else if (LIST_KEYS.has(k)) out[k] = Array.isArray(v) ? v.filter(filledObject) : []
    else out[k] = blank(v) ? null : v
  }
  return out
}
