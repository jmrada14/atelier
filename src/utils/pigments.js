/**
 * Artist pigment name -> approximate hex color map.
 * Supports direct CSS hex values as well as standard oil/acrylic/watercolor names.
 */

export const PIGMENT_COLORS = {
  // Whites & Neutrals
  'titanium white': '#F7F7F4',
  'zinc white': '#FAFAF8',
  'lead white': '#EFECE2',
  'buff titanium': '#D8CCB4',
  'unbleached titanium': '#D8CCB4',
  'parchment': '#EAE2D0',
  'ivory black': '#1C1B19',
  'mars black': '#1F1F21',
  'carbon black': '#141414',
  'lamp black': '#202124',
  'bone black': '#23201E',
  "payne's gray": '#424C59',
  "paynes gray": '#424C59',
  "payne's grey": '#424C59',
  "davy's gray": '#6C6F66',
  'neutral tint': '#3B3D42',
  'graphite': '#56595F',

  // Earth Tones
  'yellow ochre': '#C8922E',
  'gold ochre': '#C78A24',
  'raw sienna': '#B57B3E',
  'burnt sienna': '#A04A2A',
  'raw umber': '#68503B',
  'burnt umber': '#4A3426',
  'van dyke brown': '#3A2B24',
  'sepia': '#4B392C',
  'venetian red': '#9E3E2E',
  'indian red': '#7D3B32',
  'english red': '#A8422F',
  'caput mortuum': '#5C3236',
  'green earth': '#6B775B',
  'terre verte': '#6B775B',

  // Yellows
  'cadmium yellow': '#F4C400',
  'cadmium yellow light': '#F7D925',
  'cadmium yellow medium': '#F2B807',
  'cadmium yellow deep': '#F09D00',
  'lemon yellow': '#F4E83B',
  'hansa yellow': '#F6D61B',
  'indian yellow': '#D98E04',
  'naples yellow': '#E7C97E',
  'aureolin': '#EBD435',

  // Oranges & Reds
  'cadmium orange': '#EB6B17',
  'pyrolle orange': '#E65319',
  'pyrrole orange': '#E65319',
  'vermilion': '#D9381E',
  'cadmium red': '#D12622',
  'cadmium red light': '#DE3726',
  'cadmium red medium': '#C92420',
  'cadmium red deep': '#9E1B1F',
  'alizarin crimson': '#8F1D2C',
  'quinacridone red': '#B52A43',
  'quinacridone rose': '#C42E63',
  'quinacridone magenta': '#9F2B68',
  'permanent rose': '#BD2F5F',
  'opera rose': '#ED3E84',
  'phthalo red': '#A61E2B',
  'pyrrole red': '#CE2029',

  // Violets & Purples
  'dioxazine purple': '#47255B',
  'ultramarine violet': '#5D478B',
  'cobalt violet': '#9C4D8C',
  'manganese violet': '#7C4B82',
  'quinacridone violet': '#7F2E5C',

  // Blues
  'prussian blue': '#163554',
  'ultramarine': '#29489B',
  'ultramarine blue': '#29489B',
  'french ultramarine': '#264491',
  'cobalt blue': '#2560A8',
  'cerulean blue': '#2D85B8',
  'phthalo blue': '#0F3B78',
  'indigo': '#273652',
  'manganese blue': '#3E9AC2',
  'cobalt teal': '#33A19E',
  'teal': '#1E7A7C',

  // Greens
  'viridian': '#1E755C',
  'phthalo green': '#125943',
  'sap green': '#4C6B2C',
  'hookers green': '#355E3B',
  "hooker's green": '#355E3B',
  'olive green': '#5D6631',
  'permanent green': '#3C8C40',
  'emerald green': '#268C58',
  'chromium oxide green': '#4D6B44',
  'cadmium green': '#2F7D3E',

  // Metallics
  'gold': '#C5A028',
  'iridescent gold': '#CCA735',
  'silver': '#B5B8BC',
  'copper': '#B36A44',
  'bronze': '#8C6239',
}

export function resolvePigmentColor(value) {
  if (!value || typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed) return null

  // Direct hex color
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(trimmed)) {
    return trimmed
  }

  const lower = trimmed.toLowerCase()
  if (PIGMENT_COLORS[lower]) {
    return PIGMENT_COLORS[lower]
  }

  // Fuzzy substring match (e.g. "Golden Cadmium Red Medium" or "Ultramarine Blue (PB29)")
  const keys = Object.keys(PIGMENT_COLORS).sort((a, b) => b.length - a.length)
  for (const key of keys) {
    if (lower.includes(key)) {
      return PIGMENT_COLORS[key]
    }
  }

  return null
}
