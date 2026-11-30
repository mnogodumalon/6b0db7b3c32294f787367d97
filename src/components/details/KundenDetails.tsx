import type { Kunden, Projekte, Rechnungen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf, displayPart } from '@/lib/journey/rules';

export interface KundenDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Kunden;
  /** 1:N „Projekte" (kunde): VOLLE Liste — der Block filtert auf diesen Record. */
  projekteList: Projekte[];
  /** Zeilen-Klick → overlay.push auf das Projekte-Detail (nie der Edit-Dialog). */
  onOpenProjekte: (record: Projekte) => void;
  /** Kontextuelles „+": öffnet den Projekte-Dialog mit diesem Record vorgesetzt. */
  onAddProjekte?: () => void;
  /** 1:N „Rechnungen" (kunde): VOLLE Liste — der Block filtert auf diesen Record. */
  rechnungenList: Rechnungen[];
  /** Zeilen-Klick → overlay.push auf das Rechnungen-Detail (nie der Edit-Dialog). */
  onOpenRechnungen: (record: Rechnungen) => void;
  /** Kontextuelles „+": öffnet den Rechnungen-Dialog mit diesem Record vorgesetzt. */
  onAddRechnungen?: () => void;
}

export function KundenDetails({
  record,
  projekteList,
  onOpenProjekte,
  onAddProjekte,
  rechnungenList,
  onOpenRechnungen,
  onAddRechnungen,
}: KundenDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('kunden', 'firmenname')} value={record.fields.firmenname} format="text" />
        <RecordField label={fieldLabel('kunden', 'ansprech_vorname')} value={record.fields.ansprech_vorname} format="text" />
        <RecordField label={fieldLabel('kunden', 'ansprech_nachname')} value={record.fields.ansprech_nachname} format="text" />
        <RecordField label={fieldLabel('kunden', 'email')} value={record.fields.email} format="email" />
        <RecordField label={fieldLabel('kunden', 'zahlungsziel_tage')} value={record.fields.zahlungsziel_tage} format="text" />
        <RecordField label={fieldLabel('kunden', 'erfahrungsabweichung_tage')} value={record.fields.erfahrungsabweichung_tage} format="text" />
        <RecordField label={fieldLabel('kunden', 'begruendung')} value={record.fields.begruendung} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('kunden', 'rechnungsrhythmus')} value={record.fields.rechnungsrhythmus} format="pill" />
        <RecordField label={fieldLabel('kunden', 'waehrung')} value={record.fields.waehrung} format="text" />
      </RecordSection>

      <SatelliteSection
        title={appLabel('projekte')}
        items={projekteList.filter(r => extractRecordId(r.fields.kunde) === record.record_id)}
        map={r => ({ name: displayNameOf('projekte', r.fields as Record<string, unknown>) || appLabel('projekte'), meta: displayPart(r.fields.laufzeit_von) })}
        onOpen={onOpenProjekte}
        onAdd={onAddProjekte}
        getKey={r => r.record_id}
      />

      <SatelliteSection
        title={appLabel('rechnungen')}
        items={rechnungenList.filter(r => extractRecordId(r.fields.kunde) === record.record_id)}
        map={r => ({ name: displayNameOf('rechnungen', r.fields as Record<string, unknown>) || appLabel('rechnungen'), meta: displayPart(r.fields.rechnungsdatum) })}
        onOpen={onOpenRechnungen}
        onAdd={onAddRechnungen}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.KUNDEN} recordId={record.record_id} readOnly={!perms.canWrite('kunden')} />
    </>
  );
}
