import type { Buchungen, Mitarbeitende, Projekte, Tagesverteilung } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface BuchungenDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Buchungen;
  /** N:1-Ziel „Mitarbeitende": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  mitarbeitendeList: Mitarbeitende[];
  /** Klick auf die Mitarbeitende-Relation → overlay.push auf dessen Detail. */
  onOpenMitarbeitende?: (record: Mitarbeitende) => void;
  /** N:1-Ziel „Projekte": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  projekteList: Projekte[];
  /** Klick auf die Projekte-Relation → overlay.push auf dessen Detail. */
  onOpenProjekte?: (record: Projekte) => void;
  /** 1:N „Tagesverteilung" (buchung): VOLLE Liste — der Block filtert auf diesen Record. */
  tagesverteilungList: Tagesverteilung[];
  /** Zeilen-Klick → overlay.push auf das Tagesverteilung-Detail (nie der Edit-Dialog). */
  onOpenTagesverteilung: (record: Tagesverteilung) => void;
  /** Kontextuelles „+": öffnet den Tagesverteilung-Dialog mit diesem Record vorgesetzt. */
  onAddTagesverteilung?: () => void;
}

export function BuchungenDetails({
  record,
  mitarbeitendeList,
  onOpenMitarbeitende,
  projekteList,
  onOpenProjekte,
  tagesverteilungList,
  onOpenTagesverteilung,
  onAddTagesverteilung,
}: BuchungenDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const mitarbeiterTarget = mitarbeitendeList.find(r => r.record_id === extractRecordId(record.fields.mitarbeiter));
  const projektTarget = projekteList.find(r => r.record_id === extractRecordId(record.fields.projekt));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('buchungen', 'von')} value={record.fields.von} format="date" />
        <RecordField label={fieldLabel('buchungen', 'bis')} value={record.fields.bis} format="date" />
        <RecordField label={fieldLabel('buchungen', 'gesamtstunden')} value={record.fields.gesamtstunden} format="text" />
        <RecordField label={fieldLabel('buchungen', 'verbindlichkeit')} value={record.fields.verbindlichkeit} format="pill" />
        <RecordField label={fieldLabel('buchungen', 'leistungsart')} value={record.fields.leistungsart} format="pill" />
        <RecordField label={fieldLabel('buchungen', 'bemerkung')} value={record.fields.bemerkung} format="longtext" className="md:col-span-2" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={2}>
        <RecordRelation
          label={fieldLabel('buchungen', 'mitarbeiter')}
          name={mitarbeiterTarget ? (displayNameOf('mitarbeitende', mitarbeiterTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[mitarbeiterTarget?.fields.email].filter(Boolean).join(' · ') || undefined}
          onClick={mitarbeiterTarget && onOpenMitarbeitende ? () => onOpenMitarbeitende!(mitarbeiterTarget!) : undefined}
        />
        <RecordRelation
          label={fieldLabel('buchungen', 'projekt')}
          name={projektTarget ? (displayNameOf('projekte', projektTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[projektTarget?.fields.waehrung].filter(Boolean).join(' · ') || undefined}
          onClick={projektTarget && onOpenProjekte ? () => onOpenProjekte!(projektTarget!) : undefined}
        />
      </RecordSection>

      <SatelliteSection
        title={appLabel('tagesverteilung')}
        items={tagesverteilungList.filter(r => extractRecordId(r.fields.buchung) === record.record_id)}
        map={r => ({ name: displayNameOf('tagesverteilung', r.fields as Record<string, unknown>) || appLabel('tagesverteilung'), meta: undefined })}
        onOpen={onOpenTagesverteilung}
        onAdd={onAddTagesverteilung}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.BUCHUNGEN} recordId={record.record_id} readOnly={!perms.canWrite('buchungen')} />
    </>
  );
}
