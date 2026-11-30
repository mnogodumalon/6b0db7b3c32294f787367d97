import type { Planstaende, Mitarbeitende, Projekte } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface PlanstaendeDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Planstaende;
  /** N:1-Ziel „Mitarbeitende": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  mitarbeitendeList: Mitarbeitende[];
  /** Klick auf die Mitarbeitende-Relation → overlay.push auf dessen Detail. */
  onOpenMitarbeitende?: (record: Mitarbeitende) => void;
  /** N:1-Ziel „Projekte": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  projekteList: Projekte[];
  /** Klick auf die Projekte-Relation → overlay.push auf dessen Detail. */
  onOpenProjekte?: (record: Projekte) => void;
}

export function PlanstaendeDetails({
  record,
  mitarbeitendeList,
  onOpenMitarbeitende,
  projekteList,
  onOpenProjekte,
}: PlanstaendeDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const mitarbeiterTarget = mitarbeitendeList.find(r => r.record_id === extractRecordId(record.fields.mitarbeiter));
  const projektTarget = projekteList.find(r => r.record_id === extractRecordId(record.fields.projekt));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('planstaende', 'stichtag')} value={record.fields.stichtag} format="date" />
        <RecordField label={fieldLabel('planstaende', 'bezeichnung')} value={record.fields.bezeichnung} format="text" />
        <RecordField label={fieldLabel('planstaende', 'zeitraum_von')} value={record.fields.zeitraum_von} format="date" />
        <RecordField label={fieldLabel('planstaende', 'zeitraum_bis')} value={record.fields.zeitraum_bis} format="date" />
        <RecordField label={fieldLabel('planstaende', 'plan_stunden')} value={record.fields.plan_stunden} format="text" />
        <RecordField label={fieldLabel('planstaende', 'plan_betrag')} value={record.fields.plan_betrag} format="text" />
        <RecordField label={fieldLabel('planstaende', 'waehrung')} value={record.fields.waehrung} format="text" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={2}>
        <RecordRelation
          label={fieldLabel('planstaende', 'mitarbeiter')}
          name={mitarbeiterTarget ? (displayNameOf('mitarbeitende', mitarbeiterTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[mitarbeiterTarget?.fields.email].filter(Boolean).join(' · ') || undefined}
          onClick={mitarbeiterTarget && onOpenMitarbeitende ? () => onOpenMitarbeitende!(mitarbeiterTarget!) : undefined}
        />
        <RecordRelation
          label={fieldLabel('planstaende', 'projekt')}
          name={projektTarget ? (displayNameOf('projekte', projektTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[projektTarget?.fields.waehrung].filter(Boolean).join(' · ') || undefined}
          onClick={projektTarget && onOpenProjekte ? () => onOpenProjekte!(projektTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.PLANSTAENDE} recordId={record.record_id} readOnly={!perms.canWrite('planstaende')} />
    </>
  );
}
