export interface ContainerThemeConfig {
  name: string;
  icon: string;
  viewBox: string;
  path: string;
  fillRect: {
    x: number;
    width: number;
    emptyY: number;
    fullY: number;
    height: number;
  };
  textPos: { x: number; y: number };
}

export const containerThemes: Record<string, ContainerThemeConfig> = {
  beaker: {
    name: '烧杯',
    icon: '🧪',
    viewBox: '0 0 80 120',
    path: 'M15,20 L10,100 Q10,110 20,110 L60,110 Q70,110 70,100 L65,20 Z',
    fillRect: { x: 5, width: 75, emptyY: 110, fullY: 20, height: 120 },
    textPos: { x: 40, y: 70 },
  },
  test_tube: {
    name: '试管',
    icon: '🧫',
    viewBox: '0 0 80 120',
    path: 'M28,10 L28,90 Q28,110 40,110 Q52,110 52,90 L52,10 Z',
    fillRect: { x: 23, width: 34, emptyY: 110, fullY: 10, height: 120 },
    textPos: { x: 40, y: 65 },
  },
  flask: {
    name: '锥形瓶',
    icon: '⚗️',
    viewBox: '0 0 80 120',
    path: 'M30,8 L30,45 L10,100 Q8,115 25,115 L55,115 Q72,115 70,100 L50,45 L50,8 Z',
    fillRect: { x: 5, width: 70, emptyY: 115, fullY: 8, height: 120 },
    textPos: { x: 40, y: 75 },
  },
  cylinder: {
    name: '量筒',
    icon: '🧂',
    viewBox: '0 0 80 120',
    path: 'M22,10 L22,100 Q22,115 40,115 Q58,115 58,100 L58,10 Z',
    fillRect: { x: 17, width: 46, emptyY: 115, fullY: 10, height: 120 },
    textPos: { x: 40, y: 65 },
  },
  wine_glass: {
    name: '酒杯',
    icon: '🍷',
    viewBox: '0 0 80 120',
    path: 'M18,10 Q15,50 25,65 L35,70 L35,100 Q35,115 40,115 Q45,115 45,100 L45,70 L55,65 Q65,50 62,10 Z',
    fillRect: { x: 12, width: 56, emptyY: 115, fullY: 10, height: 120 },
    textPos: { x: 40, y: 50 },
  },
  mug: {
    name: '马克杯',
    icon: '☕',
    viewBox: '0 0 95 120',
    path: 'M12,15 L12,100 Q12,112 25,112 L55,112 Q68,112 68,100 L68,15 Z M68,30 Q82,30 82,55 Q82,80 68,80',
    fillRect: { x: 7, width: 66, emptyY: 112, fullY: 15, height: 120 },
    textPos: { x: 40, y: 65 },
  },
  bottle: {
    name: '药瓶',
    icon: '💊',
    viewBox: '0 0 80 120',
    path: 'M28,5 L28,25 Q12,30 12,50 L12,95 Q12,112 25,112 L55,112 Q68,112 68,95 L68,50 Q68,30 52,25 L52,5 Z',
    fillRect: { x: 7, width: 66, emptyY: 112, fullY: 5, height: 120 },
    textPos: { x: 40, y: 70 },
  },
  vase: {
    name: '花瓶',
    icon: '🏺',
    viewBox: '0 0 80 120',
    path: 'M25,8 L25,20 Q5,40 8,65 Q10,85 20,95 Q15,105 18,112 L62,112 Q65,105 60,95 Q70,85 72,65 Q75,40 55,20 L55,8 Z',
    fillRect: { x: 5, width: 70, emptyY: 112, fullY: 8, height: 120 },
    textPos: { x: 40, y: 65 },
  },
  hourglass: {
    name: '沙漏',
    icon: '⏳',
    viewBox: '0 0 80 120',
    path: 'M15,8 L65,8 L65,18 L48,55 L48,60 L65,95 L65,112 L15,112 L15,95 L32,60 L32,55 L15,18 Z',
    fillRect: { x: 10, width: 60, emptyY: 112, fullY: 8, height: 120 },
    textPos: { x: 40, y: 68 },
  },
  heart: {
    name: '爱心',
    icon: '❤️',
    viewBox: '0 0 80 120',
    path: 'M40,110 Q5,70 5,40 Q5,15 25,12 Q38,10 40,28 Q42,10 55,12 Q75,15 75,40 Q75,70 40,110 Z',
    fillRect: { x: 0, width: 80, emptyY: 110, fullY: 12, height: 120 },
    textPos: { x: 40, y: 60 },
  },
};

export const DEFAULT_THEME = 'beaker';

export function getTheme(id: string): ContainerThemeConfig {
  return containerThemes[id] || containerThemes[DEFAULT_THEME];
}

export function getFillY(theme: ContainerThemeConfig, score: number): number {
  const { emptyY, fullY } = theme.fillRect;
  return emptyY + (fullY - emptyY) * (score / 100);
}
