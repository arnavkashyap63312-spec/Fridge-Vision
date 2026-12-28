import { useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { ArrowLeft, CheckCircle2 } from 'lucide-react'
import ItemForm from '../components/ItemForm'
import HowToHelpButton from '../components/HowToHelpButton'
import AddHowToTour from '../components/AddHowTo'
import { Button, Card } from '../components/ui'
import { useInventory } from '../hooks/useInventory'
import { usePageHowTo } from '../hooks/usePageHowTo'
import { ADD_HOWTO_STORAGE_KEY } from '../utils/howTo'

interface Props {
  onViewInventory: () => void
}

export default function AddItemPage({ onViewInventory }: Props) {
  const { t } = useTranslation()
  const { add } = useInventory()
  const { showHowTo, openHowTo, closeHowTo } = usePageHowTo(ADD_HOWTO_STORAGE_KEY)
  const [successItem, setSuccessItem] = useState<string | null>(null)

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold leading-none tracking-[-0.02em] text-navy">
            {t('addItemPage.title')}
          </h1>
          <p className="mt-1 text-sm text-muted">{t('addItemPage.subtitle')}</p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={onViewInventory}>
            <ArrowLeft size={15} />
            <span>{t('addItemPage.inventory')}</span>
          </Button>
          <HowToHelpButton onClick={openHowTo} label={t('addItemPage.howToLabel')} />
        </div>
      </div>

      {successItem && (
        <div className="animate-fade-in flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-forest-border bg-forest-soft px-4 py-3 text-sm text-forest-soft-ink">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={17} />
            <span>
              <Trans
                i18nKey="addItemPage.addedToInventory"
                values={{ item: successItem }}
                components={{ strong: <strong /> }}
              />
            </span>
          </div>
          <Button variant="forest" size="sm" onClick={onViewInventory}>
            {t('addItemPage.viewInventory')}
          </Button>
        </div>
      )}

      <Card className="p-5 sm:p-6">
        <ItemForm
          submitLabel={t('addItemPage.addToInventory')}
          onSubmit={async (payload) => {
            await add(payload)
            setSuccessItem(payload.item_name)
          }}
        />
      </Card>
      {showHowTo && <AddHowToTour onClose={closeHowTo} />}
    </div>
  )
}
