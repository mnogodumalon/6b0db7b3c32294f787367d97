import type { Wechselkurse } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { usePermissions } from '@/lib/permissions';

export interface WechselkurseDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Wechselkurse;
}

export function WechselkurseDetails({
  record,
}: WechselkurseDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('wechselkurse', 'von_waehrung')} value={record.fields.von_waehrung} format="text" />
        <RecordField label={fieldLabel('wechselkurse', 'berichtswaehrung')} value={record.fields.berichtswaehrung} format="text" />
        <RecordField label={fieldLabel('wechselkurse', 'kurs')} value={record.fields.kurs} format="text" />
        <RecordField label={fieldLabel('wechselkurse', 'stichtag')} value={record.fields.stichtag} format="date" />
        <RecordField label={fieldLabel('wechselkurse', 'gueltig_ab')} value={record.fields.gueltig_ab} format="date" />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.WECHSELKURSE} recordId={record.record_id} readOnly={!perms.canWrite('wechselkurse')} />
    </>
  );
}
