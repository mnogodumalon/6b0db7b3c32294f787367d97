import type { Feiertage } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { usePermissions } from '@/lib/permissions';

export interface FeiertageDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Feiertage;
}

export function FeiertageDetails({
  record,
}: FeiertageDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('feiertage', 'datum')} value={record.fields.datum} format="date" />
        <RecordField label={fieldLabel('feiertage', 'bezeichnung')} value={record.fields.bezeichnung} format="text" />
        <RecordField label={fieldLabel('feiertage', 'region')} value={record.fields.region} format="text" />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.FEIERTAGE} recordId={record.record_id} readOnly={!perms.canWrite('feiertage')} />
    </>
  );
}
