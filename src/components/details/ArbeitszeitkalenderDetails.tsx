import type { Arbeitszeitkalender, Mitarbeitende } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface ArbeitszeitkalenderDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Arbeitszeitkalender;
  /** N:1-Ziel „Mitarbeitende": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  mitarbeitendeList: Mitarbeitende[];
  /** Klick auf die Mitarbeitende-Relation → overlay.push auf dessen Detail. */
  onOpenMitarbeitende?: (record: Mitarbeitende) => void;
}

export function ArbeitszeitkalenderDetails({
  record,
  mitarbeitendeList,
  onOpenMitarbeitende,
}: ArbeitszeitkalenderDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const mitarbeiterTarget = mitarbeitendeList.find(r => r.record_id === extractRecordId(record.fields.mitarbeiter));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('arbeitszeitkalender', 'gueltig_ab')} value={record.fields.gueltig_ab} format="date" />
        <RecordField label={fieldLabel('arbeitszeitkalender', 'wochenstunden')} value={record.fields.wochenstunden} format="text" />
        <RecordField label={fieldLabel('arbeitszeitkalender', 'stunden_montag')} value={record.fields.stunden_montag} format="text" />
        <RecordField label={fieldLabel('arbeitszeitkalender', 'stunden_dienstag')} value={record.fields.stunden_dienstag} format="text" />
        <RecordField label={fieldLabel('arbeitszeitkalender', 'stunden_mittwoch')} value={record.fields.stunden_mittwoch} format="text" />
        <RecordField label={fieldLabel('arbeitszeitkalender', 'stunden_donnerstag')} value={record.fields.stunden_donnerstag} format="text" />
        <RecordField label={fieldLabel('arbeitszeitkalender', 'stunden_freitag')} value={record.fields.stunden_freitag} format="text" />
        <RecordField label={fieldLabel('arbeitszeitkalender', 'stunden_samstag')} value={record.fields.stunden_samstag} format="text" />
        <RecordField label={fieldLabel('arbeitszeitkalender', 'stunden_sonntag')} value={record.fields.stunden_sonntag} format="text" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={1}>
        <RecordRelation
          label={fieldLabel('arbeitszeitkalender', 'mitarbeiter')}
          name={mitarbeiterTarget ? (displayNameOf('mitarbeitende', mitarbeiterTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[mitarbeiterTarget?.fields.email].filter(Boolean).join(' · ') || undefined}
          onClick={mitarbeiterTarget && onOpenMitarbeitende ? () => onOpenMitarbeitende!(mitarbeiterTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.ARBEITSZEITKALENDER} recordId={record.record_id} readOnly={!perms.canWrite('arbeitszeitkalender')} />
    </>
  );
}
