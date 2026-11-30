import type { Zahlungseingaenge, Rechnungen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface ZahlungseingaengeDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Zahlungseingaenge;
  /** N:1-Ziel „Rechnungen": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  rechnungenList: Rechnungen[];
  /** Klick auf die Rechnungen-Relation → overlay.push auf dessen Detail. */
  onOpenRechnungen?: (record: Rechnungen) => void;
}

export function ZahlungseingaengeDetails({
  record,
  rechnungenList,
  onOpenRechnungen,
}: ZahlungseingaengeDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const rechnungTarget = rechnungenList.find(r => r.record_id === extractRecordId(record.fields.rechnung));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('zahlungseingaenge', 'zahlungsdatum')} value={record.fields.zahlungsdatum} format="date" />
        <RecordField label={fieldLabel('zahlungseingaenge', 'betrag')} value={record.fields.betrag} format="text" />
        <RecordField label={fieldLabel('zahlungseingaenge', 'waehrung')} value={record.fields.waehrung} format="text" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={1}>
        <RecordRelation
          label={fieldLabel('zahlungseingaenge', 'rechnung')}
          name={rechnungTarget ? (displayNameOf('rechnungen', rechnungTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[rechnungTarget?.fields.waehrung].filter(Boolean).join(' · ') || undefined}
          onClick={rechnungTarget && onOpenRechnungen ? () => onOpenRechnungen!(rechnungTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.ZAHLUNGSEINGAENGE} recordId={record.record_id} readOnly={!perms.canWrite('zahlungseingaenge')} />
    </>
  );
}
