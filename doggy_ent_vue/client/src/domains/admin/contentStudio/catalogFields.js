export function page(id, group, title, path, build) {
  const items = []
  const text = (section, key, title, sample, hint) => {
    items.push({ id: id + '.' + key, kind: 'text', title, hint, sample, section })
  }
  const image = (section, key, title, sample, width, height, hint, device = 'both') => {
    items.push({ id: id + '.' + key, kind: 'image', title, hint, sample, width, height, device, section })
  }
  const copy = (section, rows, hint) => {
    for (const [key, title, sample, fieldHint] of rows) text(section, key, title, sample, fieldHint || hint)
  }
  const hero = (sample, desktopHint, mobileHint) => {
    image('Hero', 'hero.desktop', 'Hero photograph: desktop', sample, 2400, 600, desktopHint, 'desktop')
    image('Hero', 'hero.mobile', 'Hero photograph: mobile', sample, 780, 640, mobileHint, 'mobile')
  }
  build({ text, image, copy, hero })
  return { id, group, title, path, items }
}
