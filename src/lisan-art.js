'use strict'

const lisanArt = window.LISAN_ART
const nightArt = () => document.documentElement.dataset.theme === 'night'
const artUrls = new Map()
function artUrl(id) {
  const packed = window.LISAN_ASSETS?.[id]
  if (!packed) return lisanArt.files[id][0]
  if (!artUrls.has(id)) {
    const [mime, encoded] = packed
    const bytes = Uint8Array.fromBase64 ? Uint8Array.fromBase64(encoded) : Uint8Array.from(atob(encoded), c => c.charCodeAt(0))
    artUrls.set(id, URL.createObjectURL(new Blob([fflate.gunzipSync(bytes)], { type: mime })))
  }
  return artUrls.get(id)
}

function kitIcon(id) {
  return `<span class="ic kit-icon" aria-hidden="true" style="--symbol:url(${artUrl(id)})"></span>`
}

function artImage([day, night = day, mobileDay, mobileNight = mobileDay], cls = '', heritage = day) {
  const [, width, height] = lisanArt.files[day]
  const attrs = (light, dark) => `data-art-day="${light}" data-art-night="${dark}"`
  const image = `<img class="${mobileDay ? '' : cls}" ${attrs(day, night)} data-art-heritage="${heritage}"
    src="${artUrl(themeArt(day, night, heritage))}"
    alt="" width="${width}" height="${height}" decoding="async" ${cls === 'city' ? 'fetchpriority="high"' : 'loading="lazy"'}>`
  if (!mobileDay) return image
  const [, mobileWidth, mobileHeight] = lisanArt.files[mobileDay]
  return `<picture class="${cls}"><source media="(max-width: 640px)" ${attrs(mobileDay, mobileNight)}
    srcset="${artUrl(nightArt() ? mobileNight : mobileDay)}" width="${mobileWidth}" height="${mobileHeight}">${image}</picture>`
}

function themeArt(day, night, heritage = day) {
  return nightArt() ? night : document.documentElement.dataset.theme === 'heritage' ? heritage : day
}

function refreshThemeArt() {
  for (const element of $$('[data-art-day]')) {
    const { artDay, artNight, artHeritage } = element.dataset
    const id = themeArt(artDay, artNight, artHeritage)
    const attr = element.tagName === 'SOURCE' ? 'srcset' : 'src'
    if (element.getAttribute(attr) !== artUrl(id)) element.setAttribute(attr, artUrl(id))
  }
}

function illustratedState(key, message, action = '') {
  return `<div class="illustrated-state">${artImage([lisanArt.states[key]])}<div><p>${message}</p>${action}</div></div>`
}

function sectionBanner(key, title, copy, extra = '') {
  return `<section class="section-banner section-banner-${key}"><div><h1>${title}</h1>${copy}${extra}</div>
    ${artImage(lisanArt.sections[key], 'section-art')}</section>`
}
