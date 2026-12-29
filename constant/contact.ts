import { CVData } from './cv_2026_05_09'

export const contactHref = CVData.links.find(({ url }) => url.startsWith('mailto:'))!.url
