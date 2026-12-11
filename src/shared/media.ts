import type { Enums } from './db.types'
import type { Lang } from './i18n'

/** A self-hosted photo with its licence credit (Wikimedia Commons; see public/images/CREDITS.md). */
export type Media = {
  src: string
  width: number
  height: number
  alt: Record<Lang, string>
  credit: string
  creditUrl: string
}

/** Home page hero photo. */
export const HERO_IMAGE: Media = {
  src: '/images/hero-vasteras.webp',
  width: 1280,
  height: 720,
  alt: { en: 'Old wooden houses along the Svartån river in Västerås', sv: 'Gamla trähus längs Svartån i Västerås', hi: 'Västerås में Svartån नदी के किनारे पुराने लकड़ी के घर' },
  credit: 'Eric Bajart / Wikimedia Commons, CC BY-SA 3.0',
  creditUrl: 'https://commons.wikimedia.org/wiki/File:Rivi%C3%A8re_du_Svart%C3%A5n_%C3%A0_V%C3%A4ster%C3%A5s_-_panoramio.jpg',
}

/** Photo per event category (Wikimedia Commons; licences in public/images/CREDITS.md). */
export const CATEGORY_IMAGES: Partial<Record<Enums<'event_category'>, Media>> = {
  welcome: {
    src: '/images/welcome.webp',
    width: 960,
    height: 540,
    alt: { en: 'Stora torget in Sala, Västmanland, in winter', sv: 'Stora torget i Sala, Västmanland, på vintern', hi: 'सर्दियों में Sala (Västmanland) का Stora torget' },
    credit: 'ArildV / Wikimedia Commons, CC BY-SA 4.0',
    creditUrl: 'https://commons.wikimedia.org/wiki/File:Stora_torget_February_2025_02.jpg',
  },
  language_cafe: {
    src: '/images/language_cafe.webp',
    width: 960,
    height: 638,
    alt: { en: 'Coffee and a cinnamon bun, a typical Swedish fika', sv: 'Kaffe och kanelbulle, en typisk svensk fika', hi: 'कॉफ़ी और दालचीनी बन, एक आम स्वीडिश फ़ीका' },
    credit: 'Johannes Jansson / Wikimedia Commons, CC BY 2.5 dk',
    creditUrl: 'https://commons.wikimedia.org/wiki/File:Fika_kaffe_bulle.jpg',
  },
  culture: {
    src: '/images/culture.webp',
    width: 960,
    height: 718,
    alt: { en: 'Clay oil lamps lit for Diwali', sv: 'Tända oljelampor av lera till diwali', hi: 'दिवाली पर जलते मिट्टी के दीये' },
    credit: 'Keval Tank / Wikimedia Commons, CC BY-SA 4.0',
    creditUrl: 'https://commons.wikimedia.org/wiki/File:Diwali_celebration_India.jpg',
  },
  embassy_community: {
    src: '/images/embassy_community.webp',
    width: 960,
    height: 636,
    alt: { en: 'A colourful rangoli with a lit lamp', sv: 'En färgglad rangoli med en tänd lampa', hi: 'जलते दीये के साथ रंग-बिरंगी रंगोली' },
    credit: 'Le Priyavrat / Wikimedia Commons, CC BY-SA 4.0',
    creditUrl: 'https://commons.wikimedia.org/wiki/File:Rangoli_during_Diwali.jpg',
  },
  career: {
    src: '/images/career.webp',
    width: 960,
    height: 630,
    alt: { en: 'Visitors at a career fair', sv: 'Besökare på en arbetsmarknadsdag', hi: 'करियर मेले में आए लोग' },
    credit: 'Seattle Municipal Archives from Seattle, WA / Wikimedia Commons, CC BY 4.0',
    creditUrl: 'https://commons.wikimedia.org/wiki/File:City_of_Seattle_job_booth_at_career_fair,_circa_1965.jpg',
  },
  university: {
    src: '/images/university.webp',
    width: 960,
    height: 720,
    alt: { en: 'Students in a university library reading room', sv: 'Studenter i en läsesal på ett universitetsbibliotek', hi: 'विश्वविद्यालय पुस्तकालय के पढ़ने के कमरे में छात्र' },
    credit: 'Rolf Broberg / Wikimedia Commons, CC BY-SA 3.0',
    creditUrl: 'https://commons.wikimedia.org/wiki/File:Gbg_Kurs_o_tidningsbiblioteket_reading_room.jpg',
  },
  volunteering: {
    src: '/images/volunteering.webp',
    width: 960,
    height: 640,
    alt: { en: 'Tables of donated clothes ready to be sorted', sv: 'Bord med skänkta kläder som ska sorteras', hi: 'छाँटने के लिए रखे दान किए गए कपड़ों की मेज़ें' },
    credit: 'U.S. Navy photo by Courtney Pollock / Wikimedia Commons, Public domain',
    creditUrl: 'https://commons.wikimedia.org/wiki/File:NAVSTA_Rota_Volunteers_Get_Food_and_Donations_to_Evacuees_from_Afghanistan_(6820932).jpg',
  },
  innovation: {
    src: '/images/innovation.webp',
    width: 960,
    height: 720,
    alt: { en: 'People working together on laptops at a workshop', sv: 'Personer som arbetar tillsammans vid datorer på en workshop', hi: 'वर्कशॉप में लैपटॉप पर साथ काम करते लोग' },
    credit: 'Ciell / Wikimedia Commons, CC BY-SA 4.0',
    creditUrl: 'https://commons.wikimedia.org/wiki/File:Hackathon_participants_20221112-3.jpg',
  },
  family_sports: {
    src: '/images/family_sports.webp',
    width: 960,
    height: 720,
    alt: { en: 'A lakeside park where families spend time outdoors', sv: 'En park vid sjön där familjer är ute', hi: 'झील के किनारे पार्क जहाँ परिवार बाहर समय बिताते हैं' },
    credit: 'Dependability / Wikimedia Commons, CC BY-SA 4.0',
    creditUrl: 'https://commons.wikimedia.org/wiki/File:Bj%C3%B6rn%C3%B6n_s%C3%B6dra_badet_V%C3%A4ster%C3%A5s_2023.jpg',
  },
}

export function categoryImage(category: Enums<'event_category'>): Media | null {
  return CATEGORY_IMAGES[category] ?? null
}

/** Photos of Västerås for the home page and city sections. */
export const PLACE_IMAGES = {
  river: {
    src: '/images/vasteras-river.webp',
    width: 960,
    height: 720,
    alt: { en: 'The Svartån river and the city hall tower in central Västerås', sv: 'Svartån och stadshustornet i centrala Västerås', hi: 'मध्य Västerås में Svartån नदी और सिटी हॉल का टावर' },
    credit: 'Barnos / Wikimedia Commons, CC BY-SA 4.0',
    creditUrl: 'https://commons.wikimedia.org/wiki/File:V%C3%A4ster%C3%A5s_am_Svart%C3%A5n.jpg',
  },
  lake: {
    src: '/images/vasteras-lake.webp',
    width: 960,
    height: 720,
    alt: { en: 'A summer beach on Lake Mälaren in Västerås', sv: 'En sommarstrand vid Mälaren i Västerås', hi: 'Västerås में Mälaren झील के किनारे गर्मियों का तट' },
    credit: 'Dependability / Wikimedia Commons, CC BY-SA 4.0',
    creditUrl: 'https://commons.wikimedia.org/wiki/File:Bj%C3%B6rn%C3%B6badet_V%C3%A4ster%C3%A5s_2023.jpg',
  },
} satisfies Record<string, Media>
