import type { Abwesenheiten, Mitarbeitende } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface AbwesenheitenDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Abwesenheiten;
  /** N:1-Ziel „Mitarbeitende": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  mitarbeitendeList: Mitarbeitende[];
  /** Klick auf die Mitarbeitende-Relation → overlay.push auf dessen Detail. */
  onOpenMitarbeitende?: (record: Mitarbeitende) => void;
}

export function AbwesenheitenDetails({
  record,
  mitarbeitendeList,
  onOpenMitarbeitende,
}: AbwesenheitenDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const mitarbeiterTarget = mitarbeitendeList.find(r => r.record_id === extractRecordId(record.fields.mitarbeiter));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('abwesenheiten', 'art')} value={record.fields.art} format="pill" />
        <RecordField label={fieldLabel('abwesenheiten', 'von')} value={record.fields.von} format="date" />
        <RecordField label={fieldLabel('abwesenheiten', 'bis')} value={record.fields.bis} format="date" />
        <RecordField label={fieldLabel('abwesenheiten', 'stunden_pro_tag')} value={record.fields.stunden_pro_tag} format="text" />
        <RecordField label={fieldLabel('abwesenheiten', 'bemerkung')} value={record.fields.bemerkung} format="longtext" className="md:col-span-2" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={1}>
        <RecordRelation
          label={fieldLabel('abwesenheiten', 'mitarbeiter')}
          name={mitarbeiterTarget ? (displayNameOf('mitarbeitende', mitarbeiterTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[mitarbeiterTarget?.fields.email].filter(Boolean).join(' · ') || undefined}
          onClick={mitarbeiterTarget && onOpenMitarbeitende ? () => onOpenMitarbeitende!(mitarbeiterTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.ABWESENHEITEN} recordId={record.record_id} readOnly={!perms.canWrite('abwesenheiten')} />
    </>
  );
}
