import type { Tagesverteilung, Buchungen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface TagesverteilungDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Tagesverteilung;
  /** N:1-Ziel „Buchungen": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  buchungenList: Buchungen[];
  /** Klick auf die Buchungen-Relation → overlay.push auf dessen Detail. */
  onOpenBuchungen?: (record: Buchungen) => void;
}

export function TagesverteilungDetails({
  record,
  buchungenList,
  onOpenBuchungen,
}: TagesverteilungDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const buchungTarget = buchungenList.find(r => r.record_id === extractRecordId(record.fields.buchung));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('tagesverteilung', 'tag')} value={record.fields.tag} format="date" />
        <RecordField label={fieldLabel('tagesverteilung', 'stunden')} value={record.fields.stunden} format="text" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={1}>
        <RecordRelation
          label={fieldLabel('tagesverteilung', 'buchung')}
          name={buchungTarget ? (displayNameOf('buchungen', buchungTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={undefined}
          onClick={buchungTarget && onOpenBuchungen ? () => onOpenBuchungen!(buchungTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.TAGESVERTEILUNG} recordId={record.record_id} readOnly={!perms.canWrite('tagesverteilung')} />
    </>
  );
}
