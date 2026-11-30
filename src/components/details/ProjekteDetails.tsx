import type { Projekte, Kunden, Buchungen, Rechnungen, IstLeistungen, Planstaende } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf, displayPart } from '@/lib/journey/rules';

export interface ProjekteDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Projekte;
  /** N:1-Ziel „Kunden": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  kundenList: Kunden[];
  /** Klick auf die Kunden-Relation → overlay.push auf dessen Detail. */
  onOpenKunden?: (record: Kunden) => void;
  /** 1:N „Buchungen" (projekt): VOLLE Liste — der Block filtert auf diesen Record. */
  buchungenList: Buchungen[];
  /** Zeilen-Klick → overlay.push auf das Buchungen-Detail (nie der Edit-Dialog). */
  onOpenBuchungen: (record: Buchungen) => void;
  /** Kontextuelles „+": öffnet den Buchungen-Dialog mit diesem Record vorgesetzt. */
  onAddBuchungen?: () => void;
  /** 1:N „Rechnungen" (projekt): VOLLE Liste — der Block filtert auf diesen Record. */
  rechnungenList: Rechnungen[];
  /** Zeilen-Klick → overlay.push auf das Rechnungen-Detail (nie der Edit-Dialog). */
  onOpenRechnungen: (record: Rechnungen) => void;
  /** Kontextuelles „+": öffnet den Rechnungen-Dialog mit diesem Record vorgesetzt. */
  onAddRechnungen?: () => void;
  /** 1:N „Ist-Leistungen" (projekt): VOLLE Liste — der Block filtert auf diesen Record. */
  istLeistungenList: IstLeistungen[];
  /** Zeilen-Klick → overlay.push auf das IstLeistungen-Detail (nie der Edit-Dialog). */
  onOpenIstLeistungen: (record: IstLeistungen) => void;
  /** Kontextuelles „+": öffnet den IstLeistungen-Dialog mit diesem Record vorgesetzt. */
  onAddIstLeistungen?: () => void;
  /** 1:N „Planstände" (projekt): VOLLE Liste — der Block filtert auf diesen Record. */
  planstaendeList: Planstaende[];
  /** Zeilen-Klick → overlay.push auf das Planstaende-Detail (nie der Edit-Dialog). */
  onOpenPlanstaende: (record: Planstaende) => void;
  /** Kontextuelles „+": öffnet den Planstaende-Dialog mit diesem Record vorgesetzt. */
  onAddPlanstaende?: () => void;
}

export function ProjekteDetails({
  record,
  kundenList,
  onOpenKunden,
  buchungenList,
  onOpenBuchungen,
  onAddBuchungen,
  rechnungenList,
  onOpenRechnungen,
  onAddRechnungen,
  istLeistungenList,
  onOpenIstLeistungen,
  onAddIstLeistungen,
  planstaendeList,
  onOpenPlanstaende,
  onAddPlanstaende,
}: ProjekteDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const kundeTarget = kundenList.find(r => r.record_id === extractRecordId(record.fields.kunde));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('projekte', 'bezeichnung')} value={record.fields.bezeichnung} format="text" />
        <RecordField label={fieldLabel('projekte', 'projektart')} value={record.fields.projektart} format="pill" />
        <RecordField label={fieldLabel('projekte', 'laufzeit_von')} value={record.fields.laufzeit_von} format="date" />
        <RecordField label={fieldLabel('projekte', 'laufzeit_bis')} value={record.fields.laufzeit_bis} format="date" />
        <RecordField label={fieldLabel('projekte', 'waehrung')} value={record.fields.waehrung} format="text" />
        <RecordField label={fieldLabel('projekte', 'stundensatz')} value={record.fields.stundensatz} format="text" />
        <RecordField label={fieldLabel('projekte', 'satz_gueltig_ab')} value={record.fields.satz_gueltig_ab} format="date" />
        <RecordField label={fieldLabel('projekte', 'rechnungsrhythmus')} value={record.fields.rechnungsrhythmus} format="pill" />
        <RecordField label={fieldLabel('projekte', 'zahlungsziel_tage')} value={record.fields.zahlungsziel_tage} format="text" />
        <RecordField label={fieldLabel('projekte', 'erfahrungsabweichung_tage')} value={record.fields.erfahrungsabweichung_tage} format="text" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={1}>
        <RecordRelation
          label={fieldLabel('projekte', 'kunde')}
          name={kundeTarget ? (displayNameOf('kunden', kundeTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[kundeTarget?.fields.email].filter(Boolean).join(' · ') || undefined}
          onClick={kundeTarget && onOpenKunden ? () => onOpenKunden!(kundeTarget!) : undefined}
        />
      </RecordSection>

      <SatelliteSection
        title={appLabel('buchungen')}
        items={buchungenList.filter(r => extractRecordId(r.fields.projekt) === record.record_id)}
        map={r => ({ name: displayNameOf('buchungen', r.fields as Record<string, unknown>) || appLabel('buchungen'), meta: displayPart(r.fields.von) })}
        onOpen={onOpenBuchungen}
        onAdd={onAddBuchungen}
        getKey={r => r.record_id}
      />

      <SatelliteSection
        title={appLabel('rechnungen')}
        items={rechnungenList.filter(r => extractRecordId(r.fields.projekt) === record.record_id)}
        map={r => ({ name: displayNameOf('rechnungen', r.fields as Record<string, unknown>) || appLabel('rechnungen'), meta: displayPart(r.fields.rechnungsdatum) })}
        onOpen={onOpenRechnungen}
        onAdd={onAddRechnungen}
        getKey={r => r.record_id}
      />

      <SatelliteSection
        title={appLabel('ist_leistungen')}
        items={istLeistungenList.filter(r => extractRecordId(r.fields.projekt) === record.record_id)}
        map={r => ({ name: displayNameOf('ist_leistungen', r.fields as Record<string, unknown>) || appLabel('ist_leistungen'), meta: displayPart(r.fields.leistungsdatum) })}
        onOpen={onOpenIstLeistungen}
        onAdd={onAddIstLeistungen}
        getKey={r => r.record_id}
      />

      <SatelliteSection
        title={appLabel('planstaende')}
        items={planstaendeList.filter(r => extractRecordId(r.fields.projekt) === record.record_id)}
        map={r => ({ name: displayNameOf('planstaende', r.fields as Record<string, unknown>) || appLabel('planstaende'), meta: displayPart(r.fields.stichtag) })}
        onOpen={onOpenPlanstaende}
        onAdd={onAddPlanstaende}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.PROJEKTE} recordId={record.record_id} readOnly={!perms.canWrite('projekte')} />
    </>
  );
}
