import type { Teams, Mitarbeitende } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf, displayPart } from '@/lib/journey/rules';

export interface TeamsDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Teams;
  /** 1:N „Mitarbeitende" (team): VOLLE Liste — der Block filtert auf diesen Record. */
  mitarbeitendeList: Mitarbeitende[];
  /** Zeilen-Klick → overlay.push auf das Mitarbeitende-Detail (nie der Edit-Dialog). */
  onOpenMitarbeitende: (record: Mitarbeitende) => void;
  /** Kontextuelles „+": öffnet den Mitarbeitende-Dialog mit diesem Record vorgesetzt. */
  onAddMitarbeitende?: () => void;
}

export function TeamsDetails({
  record,
  mitarbeitendeList,
  onOpenMitarbeitende,
  onAddMitarbeitende,
}: TeamsDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('teams', 'team_name')} value={record.fields.team_name} format="text" />
        <RecordField label={fieldLabel('teams', 'beschreibung')} value={record.fields.beschreibung} format="longtext" className="md:col-span-2" />
      </RecordSection>

      <SatelliteSection
        title={appLabel('mitarbeitende')}
        items={mitarbeitendeList.filter(r => extractRecordId(r.fields.team) === record.record_id)}
        map={r => ({ name: displayNameOf('mitarbeitende', r.fields as Record<string, unknown>) || appLabel('mitarbeitende'), meta: displayPart(r.fields.eintrittsdatum) })}
        onOpen={onOpenMitarbeitende}
        onAdd={onAddMitarbeitende}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.TEAMS} recordId={record.record_id} readOnly={!perms.canWrite('teams')} />
    </>
  );
}
