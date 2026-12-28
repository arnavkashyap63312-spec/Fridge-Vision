import i18n from '../i18n'

export function getStorageLocationLabel(location?: string | null): string {
  const value = (location ?? '').trim()
  switch (value.toLowerCase()) {
    case 'fridge':
      return i18n.t('storageUi.fridge')
    case 'freezer':
      return i18n.t('storageUi.freezer')
    case 'pantry':
      return i18n.t('storageUi.pantry')
    default:
      return value || i18n.t('storageUi.fridge')
  }
}
