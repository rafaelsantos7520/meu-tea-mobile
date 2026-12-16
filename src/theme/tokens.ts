export const colors = {
  primary: '#004D99',
  onPrimary: '#FFFFFF',
  primaryContainer: '#1565C0',
  onPrimaryContainer: '#DAE5FF',

  secondary: '#006A61',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#9FF2E5',
  onSecondaryContainer: '#0E7167',

  tertiary: '#793F00',
  onTertiary: '#FFFFFF',
  tertiaryContainer: '#9C5300',
  onTertiaryContainer: '#FFDFC8',

  error: '#BA1A1A',
  onError: '#FFFFFF',
  errorContainer: '#FFDAD6',
  onErrorContainer: '#93000A',

  background: '#F9F9FF',
  surface: '#F9F9FF',
  surfaceLowest: '#FFFFFF',
  surfaceLow: '#F2F3FB',
  surfaceContainer: '#ECEDF6',
  surfaceHigh: '#E7E8F0',
  surfaceHighest: '#E1E2EA',

  onSurface: '#191C21',
  onSurfaceVariant: '#424752',
  outline: '#727783',
  outlineVariant: '#C2C6D4',

  teaBlue: '#0D5BB5',
  teaBlueSoft: '#E8F1FC',
  teaGreen: '#0F7B4F',
  teaGreenSoft: '#E4F5EC',
  teaYellow: '#9A5B00',
  teaYellowSoft: '#FEF4DC',
  teaRed: '#B92B27',
  teaRedSoft: '#FDECEC',
} as const;

export const radius = {
  sm: 6,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  section: 32,
  pageMargin: 20,
} as const;

export const fonts = {
  headlineSemiBold: 'Outfit_600SemiBold',
  headlineBold: 'Outfit_700Bold',
  bodyRegular: 'Lato_400Regular',
  bodyBold: 'Lato_700Bold',
  monoMedium: 'RedHatMono_500Medium',
} as const;
