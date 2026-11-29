import type { ReactNode } from 'react'

export type IconName =
  | 'paw'
  | 'sprout'
  | 'compass'
  | 'people'
  | 'mic'
  | 'pen'
  | 'dumbbell'
  | 'ball'
  | 'cake'
  | 'yarn'
  | 'hammer'
  | 'scissors'
  | 'mountain'
  | 'bell'
  | 'calendar'
  | 'image'
  | 'skip'
  | 'refresh'
  | 'heart'
  | 'message'
  | 'share'
  | 'bookmark'
  | 'external'
  | 'flag'
  | 'pot'
  | 'house'
  | 'play'
  | 'pause'
  | 'mail'
  | 'lock'
  | 'sun'
  | 'trophy'
  | 'arrow'
  | 'back'
  | 'book'
  | 'camera'
  | 'check'
  | 'chevron'
  | 'clock'
  | 'close'
  | 'companion'
  | 'community'
  | 'cook'
  | 'craft'
  | 'dance'
  | 'edit'
  | 'game'
  | 'garden'
  | 'home'
  | 'leaf'
  | 'music'
  | 'outdoor'
  | 'palette'
  | 'plus'
  | 'profile'
  | 'spark'
  | 'sport'

export function Icon({ name, size = 22, strokeWidth = 1.8 }: { name: IconName; size?: number; strokeWidth?: number }) {
  const paths: Record<IconName, ReactNode> = {
    paw: <><ellipse cx="12" cy="16" rx="4.6" ry="3.8" /><ellipse cx="6" cy="10.5" rx="1.9" ry="2.4" /><ellipse cx="9.6" cy="6.6" rx="1.9" ry="2.5" /><ellipse cx="14.4" cy="6.6" rx="1.9" ry="2.5" /><ellipse cx="18" cy="10.5" rx="1.9" ry="2.4" /></>,
    sprout: <><path d="M7 21h10l-1.2-5H8.2z" /><path d="M12 16v-5M12 11c0-3.5-2.5-5.5-6-5.5 0 3.5 2.5 5.5 6 5.5ZM12 12c0-3 2-5 5.5-5 0 3-2 5-5.5 5Z" /></>,
    compass: <><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></>,
    people: <><circle cx="9" cy="8" r="3.2" /><path d="M3 20c.6-3.6 3-5.6 6-5.6s5.4 2 6 5.6" /><circle cx="17" cy="9" r="2.4" /><path d="M16.5 14.2c2.6.2 4.1 2 4.5 4.8" /></>,
    mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6" /></>,
    pen: <><path d="M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5z" /><path d="M13.5 7l3 3M4 20h16" /></>,
    dumbbell: <><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" /></>,
    ball: <><circle cx="12" cy="12" r="9" /><path d="m12 7.5 4 3-1.5 4.5h-5L8 10.5zM12 3v4.5M16 10.5l4.5-1.5M14.5 15l2.5 4M9.5 15 7 19M8 10.5 3.5 9" /></>,
    cake: <><path d="M4 21h16v-7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2z" /><path d="M4 16c1.5 1.3 3 1.3 4 0 1 1.3 3 1.3 4 0 1 1.3 3 1.3 4 0 1 1.3 2.5 1.3 4 0M12 12V8M12 5.5c-.8-.7-.8-1.7 0-2.5.8.8.8 1.8 0 2.5Z" /></>,
    yarn: <><circle cx="11" cy="12" r="7.5" /><path d="M5 8.5c4 0 9 3 11.5 8M4.2 13c3.5-.3 8 1.5 10 6M8 5c3 1 7 4.5 8.4 9.5M18 18c1.5 1 2.5 2 3 3" /></>,
    hammer: <><path d="m14 10-9.5 9.5a1.8 1.8 0 0 0 2.5 2.5L16.5 12.5" /><path d="m13 6 5-3 3 3-3 5-2.5 1.5-4-4z" /></>,
    scissors: <><circle cx="6" cy="17" r="3" /><circle cx="6" cy="7" r="3" /><path d="M8.5 15.5 20 5M8.5 8.5 20 19M13 12h.01" /></>,
    mountain: <><path d="m2 20 7-12 4 6 2.5-3.5L22 20z" /><path d="m7.5 10.5 1.5 1.5 1.5-1.5" /></>,
    bell: <><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 20.5a2.2 2.2 0 0 0 4 0" /></>,
    calendar: <><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2" /></>,
    image: <><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="9.5" r="1.8" /><path d="m3.5 17 5-4.5 4 3.5 3-2.5 5 4" /></>,
    skip: <><path d="M5 6v12l9-6zM18 6v12" /></>,
    refresh: <><path d="M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4" /></>,
    heart: <><path d="M12 20s-7.5-4.5-7.5-10.2A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.4C19.5 15.5 12 20 12 20Z" /></>,
    message: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4H6.5" /><path d="M4 5.5V13" /></>,
    share: <><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 13v5.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V13" /></>,
    bookmark: <><path d="M6.5 3.5h11v17l-5.5-4-5.5 4z" /></>,
    external: <><path d="M14 4h6v6M20 4l-9 9M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10" /></>,
    flag: <><path d="M5 21V4M5 4.5c5-2.5 8 2.5 14 0v9c-6 2.5-9-2.5-14 0" /></>,
    pot: <><path d="M5 10h14l-1.5 10h-11z" /><path d="M4 10h16M12 10V6M12 6c-2 0-3.5-1.3-3.5-3 2 0 3.5 1.3 3.5 3Zm0 0c2 0 3.5-1.3 3.5-3-2 0-3.5 1.3-3.5 3Z" /></>,
    house: <><path d="M3.5 11 12 4l8.5 7" /><path d="M5.5 9.5V20h13V9.5" /><path d="M10 20v-5.5h4V20" /></>,
    arrow: <><path d="M5 12h14M14 7l5 5-5 5" /></>,
    play: <><path d="M8 5.5v13l10.5-6.5z" /></>,
    pause: <><path d="M8 5v14M16 5v14" /></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7 8 6 8-6" /></>,
    lock: <><rect x="5" y="10" width="14" height="10" rx="3" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
    trophy: <><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8M9.5 17h5" /></>,
    back: <><path d="m15 18-6-6 6-6" /></>,
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5zM20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5a2.5 2.5 0 0 1 2.5 2.5z" /></>,
    camera: <><path d="M14.5 5 13 3H8L6.5 5H3v15h18V5z" /><circle cx="12" cy="12" r="4" /></>,
    check: <><path d="m5 12 4 4L19 6" /></>,
    chevron: <><path d="m9 18 6-6-6-6" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    close: <><path d="m7 7 10 10M17 7 7 17" /></>,
    companion: <><path d="M7 11V8a5 5 0 0 1 10 0v3M5 15a7 7 0 0 0 14 0v-4H5z" /><path d="M9 14h.01M15 14h.01M10 17c1.3 1 2.7 1 4 0" /></>,
    community: <><circle cx="9" cy="8" r="3" /><circle cx="17" cy="10" r="2" /><path d="M3 20a6 6 0 0 1 12 0M14 16a4.5 4.5 0 0 1 7 3.7" /></>,
    cook: <><path d="M6 10c-3-3 1-6 3-4 1-4 6-3 6 0 4-1 5 4 2 6v7H7v-7" /><path d="M7 15h10" /></>,
    craft: <><circle cx="8" cy="8" r="3" /><circle cx="8" cy="16" r="3" /><path d="m10 10 9 9M10 14l9-9" /></>,
    dance: <><circle cx="13" cy="4" r="2" /><path d="m9 21 2-7-3-4 5-3 3 4 4 1M11 14l5 5" /></>,
    edit: <><path d="m4 20 4.5-1L19 8.5 15.5 5 5 15.5zM13.5 7l3.5 3.5" /></>,
    game: <><path d="M7 8h10a5 5 0 0 1 4.5 7.2l-1.2 2.4a2 2 0 0 1-3.3.4l-2-2H9l-2 2a2 2 0 0 1-3.3-.4l-1.2-2.4A5 5 0 0 1 7 8Z" /><path d="M7 11v4M5 13h4M16 12h.01M19 14h.01" /></>,
    garden: <><path d="M12 21V10M12 14c-5 0-7-3-7-7 5 0 7 3 7 7ZM12 11c0-5 3-7 7-7 0 5-3 7-7 7Z" /></>,
    home: <><path d="m3 11 9-8 9 8v10h-6v-6H9v6H3z" /></>,
    leaf: <><path d="M20 4C11 4 5 8 5 15c0 2 1 4 3 5 0-7 5-10 10-13-4 4-7 8-8 13 6 0 10-5 10-16Z" /></>,
    music: <><path d="M9 18V5l10-2v13M9 10l10-2" /><circle cx="6" cy="18" r="3" /><circle cx="16" cy="16" r="3" /></>,
    outdoor: <><path d="m3 20 6-10 3 5 3-6 6 11z" /><path d="M16 5h.01M4 20h17" /></>,
    palette: <><path d="M12 3a9 9 0 0 0 0 18h1.5a2 2 0 0 0 0-4H12a2 2 0 0 1 0-4h5a4 4 0 0 0 4-4c0-3.5-4-6-9-6Z" /><path d="M7.5 9h.01M10 6.5h.01M15 7h.01" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    profile: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    spark: <><path d="M12 2c.5 5 2 7 7 7-5 .5-7 2-7 7-.5-5-2-7-7-7 5-.5 7-2 7-7ZM19 16c.2 2 1 2.8 3 3-2 .2-2.8 1-3 3-.2-2-1-2.8-3-3 2-.2 2.8-1 3-3Z" /></>,
    sport: <><circle cx="12" cy="12" r="9" /><path d="m8 5 4 3 4-3M3 11l5 3-1 5M21 11l-5 3 1 5M8 14h8" /></>,
  }
  return <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}
