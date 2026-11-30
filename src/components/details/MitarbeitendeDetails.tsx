import type { Mitarbeitende, Teams, Arbeitszeitkalender, Projektquoten, Abwesenheiten, Buchungen, IstLeistungen, Planstaende } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf, displayPart } from '@/lib/journey/rules';

export interface MitarbeitendeDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Mitarbeitende;
  /** N:1-Ziel „Teams": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  teamsList: Teams[];
  /** Klick auf die Teams-Relation → overlay.push auf dessen Detail. */
  onOpenTeams?: (record: Teams) => void;
  /** 1:N „Arbeitszeitkalender" (mitarbeiter): VOLLE Liste — der Block filtert auf diesen Record. */
  arbeitszeitkalenderList: Arbeitszeitkalender[];
  /** Zeilen-Klick → overlay.push auf das Arbeitszeitkalender-Detail (nie der Edit-Dialog). */
  onOpenArbeitszeitkalender: (record: Arbeitszeitkalender) => void;
  /** Kontextuelles „+": öffnet den Arbeitszeitkalender-Dialog mit diesem Record vorgesetzt. */
  onAddArbeitszeitkalender?: () => void;
  /** 1:N „Projektquoten" (mitarbeiter): VOLLE Liste — der Block filtert auf diesen Record. */
  projektquotenList: Projektquoten[];
  /** Zeilen-Klick → overlay.push auf das Projektquoten-Detail (nie der Edit-Dialog). */
  onOpenProjektquoten: (record: Projektquoten) => void;
  /** Kontextuelles „+": öffnet den Projektquoten-Dialog mit diesem Record vorgesetzt. */
  onAddProjektquoten?: () => void;
  /** 1:N „Abwesenheiten" (mitarbeiter): VOLLE Liste — der Block filtert auf diesen Record. */
  abwesenheitenList: Abwesenheiten[];
  /** Zeilen-Klick → overlay.push auf das Abwesenheiten-Detail (nie der Edit-Dialog). */
  onOpenAbwesenheiten: (record: Abwesenheiten) => void;
  /** Kontextuelles „+": öffnet den Abwesenheiten-Dialog mit diesem Record vorgesetzt. */
  onAddAbwesenheiten?: () => void;
  /** 1:N „Buchungen" (mitarbeiter): VOLLE Liste — der Block filtert auf diesen Record. */
  buchungenList: Buchungen[];
  /** Zeilen-Klick → overlay.push auf das Buchungen-Detail (nie der Edit-Dialog). */
  onOpenBuchungen: (record: Buchungen) => void;
  /** Kontextuelles „+": öffnet den Buchungen-Dialog mit diesem Record vorgesetzt. */
  onAddBuchungen?: () => void;
  /** 1:N „Ist-Leistungen" (mitarbeiter): VOLLE Liste — der Block filtert auf diesen Record. */
  istLeistungenList: IstLeistungen[];
  /** Zeilen-Klick → overlay.push auf das IstLeistungen-Detail (nie der Edit-Dialog). */
  onOpenIstLeistungen: (record: IstLeistungen) => void;
  /** Kontextuelles „+": öffnet den IstLeistungen-Dialog mit diesem Record vorgesetzt. */
  onAddIstLeistungen?: () => void;
  /** 1:N „Planstände" (mitarbeiter): VOLLE Liste — der Block filtert auf diesen Record. */
  planstaendeList: Planstaende[];
  /** Zeilen-Klick → overlay.push auf das Planstaende-Detail (nie der Edit-Dialog). */
  onOpenPlanstaende: (record: Planstaende) => void;
  /** Kontextuelles „+": öffnet den Planstaende-Dialog mit diesem Record vorgesetzt. */
  onAddPlanstaende?: () => void;
}

export function MitarbeitendeDetails({
  record,
  teamsList,
  onOpenTeams,
  arbeitszeitkalenderList,
  onOpenArbeitszeitkalender,
  onAddArbeitszeitkalender,
  projektquotenList,
  onOpenProjektquoten,
  onAddProjektquoten,
  abwesenheitenList,
  onOpenAbwesenheiten,
  onAddAbwesenheiten,
  buchungenList,
  onOpenBuchungen,
  onAddBuchungen,
  istLeistungenList,
  onOpenIstLeistungen,
  onAddIstLeistungen,
  planstaendeList,
  onOpenPlanstaende,
  onAddPlanstaende,
}: MitarbeitendeDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const teamTarget = teamsList.find(r => r.record_id === extractRecordId(record.fields.team));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('mitarbeitende', 'vorname')} value={record.fields.vorname} format="text" />
        <RecordField label={fieldLabel('mitarbeitende', 'nachname')} value={record.fields.nachname} format="text" />
        <RecordField label={fieldLabel('mitarbeitende', 'email')} value={record.fields.email} format="email" />
        <RecordField label={fieldLabel('mitarbeitende', 'erfahrungsstufe')} value={record.fields.erfahrungsstufe} format="pill" />
        <RecordField label={fieldLabel('mitarbeitende', 'rolle')} value={record.fields.rolle} format="pill" />
        <RecordField label={fieldLabel('mitarbeitende', 'eintrittsdatum')} value={record.fields.eintrittsdatum} format="date" />
        <RecordField label={fieldLabel('mitarbeitende', 'aktiv')} value={record.fields.aktiv} format="bool" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={1}>
        <RecordRelation
          label={fieldLabel('mitarbeitende', 'team')}
          name={teamTarget ? (displayNameOf('teams', teamTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={undefined}
          onClick={teamTarget && onOpenTeams ? () => onOpenTeams!(teamTarget!) : undefined}
        />
      </RecordSection>

      <SatelliteSection
        title={appLabel('arbeitszeitkalender')}
        items={arbeitszeitkalenderList.filter(r => extractRecordId(r.fields.mitarbeiter) === record.record_id)}
        map={r => ({ name: displayNameOf('arbeitszeitkalender', r.fields as Record<string, unknown>) || appLabel('arbeitszeitkalender'), meta: undefined })}
        onOpen={onOpenArbeitszeitkalender}
        onAdd={onAddArbeitszeitkalender}
        getKey={r => r.record_id}
      />

      <SatelliteSection
        title={appLabel('projektquoten')}
        items={projektquotenList.filter(r => extractRecordId(r.fields.mitarbeiter) === record.record_id)}
        map={r => ({ name: displayNameOf('projektquoten', r.fields as Record<string, unknown>) || appLabel('projektquoten'), meta: displayPart(r.fields.gueltig_bis) })}
        onOpen={onOpenProjektquoten}
        onAdd={onAddProjektquoten}
        getKey={r => r.record_id}
      />

      <SatelliteSection
        title={appLabel('abwesenheiten')}
        items={abwesenheitenList.filter(r => extractRecordId(r.fields.mitarbeiter) === record.record_id)}
        map={r => ({ name: displayNameOf('abwesenheiten', r.fields as Record<string, unknown>) || appLabel('abwesenheiten'), meta: displayPart(r.fields.von) })}
        onOpen={onOpenAbwesenheiten}
        onAdd={onAddAbwesenheiten}
        getKey={r => r.record_id}
      />

      <SatelliteSection
        title={appLabel('buchungen')}
        items={buchungenList.filter(r => extractRecordId(r.fields.mitarbeiter) === record.record_id)}
        map={r => ({ name: displayNameOf('buchungen', r.fields as Record<string, unknown>) || appLabel('buchungen'), meta: displayPart(r.fields.von) })}
        onOpen={onOpenBuchungen}
        onAdd={onAddBuchungen}
        getKey={r => r.record_id}
      />

      <SatelliteSection
        title={appLabel('ist_leistungen')}
        items={istLeistungenList.filter(r => extractRecordId(r.fields.mitarbeiter) === record.record_id)}
        map={r => ({ name: displayNameOf('ist_leistungen', r.fields as Record<string, unknown>) || appLabel('ist_leistungen'), meta: displayPart(r.fields.leistungsdatum) })}
        onOpen={onOpenIstLeistungen}
        onAdd={onAddIstLeistungen}
        getKey={r => r.record_id}
      />

      <SatelliteSection
        title={appLabel('planstaende')}
        items={planstaendeList.filter(r => extractRecordId(r.fields.mitarbeiter) === record.record_id)}
        map={r => ({ name: displayNameOf('planstaende', r.fields as Record<string, unknown>) || appLabel('planstaende'), meta: displayPart(r.fields.stichtag) })}
        onOpen={onOpenPlanstaende}
        onAdd={onAddPlanstaende}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.MITARBEITENDE} recordId={record.record_id} readOnly={!perms.canWrite('mitarbeitende')} />
    </>
  );
}
