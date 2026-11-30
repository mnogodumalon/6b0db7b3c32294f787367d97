import type { Rechnungen, Projekte, Kunden, Zahlungseingaenge } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf, displayPart } from '@/lib/journey/rules';

export interface RechnungenDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Rechnungen;
  /** N:1-Ziel „Projekte": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  projekteList: Projekte[];
  /** Klick auf die Projekte-Relation → overlay.push auf dessen Detail. */
  onOpenProjekte?: (record: Projekte) => void;
  /** N:1-Ziel „Kunden": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  kundenList: Kunden[];
  /** Klick auf die Kunden-Relation → overlay.push auf dessen Detail. */
  onOpenKunden?: (record: Kunden) => void;
  /** 1:N „Zahlungseingänge" (rechnung): VOLLE Liste — der Block filtert auf diesen Record. */
  zahlungseingaengeList: Zahlungseingaenge[];
  /** Zeilen-Klick → overlay.push auf das Zahlungseingaenge-Detail (nie der Edit-Dialog). */
  onOpenZahlungseingaenge: (record: Zahlungseingaenge) => void;
  /** Kontextuelles „+": öffnet den Zahlungseingaenge-Dialog mit diesem Record vorgesetzt. */
  onAddZahlungseingaenge?: () => void;
}

export function RechnungenDetails({
  record,
  projekteList,
  onOpenProjekte,
  kundenList,
  onOpenKunden,
  zahlungseingaengeList,
  onOpenZahlungseingaenge,
  onAddZahlungseingaenge,
}: RechnungenDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const projektTarget = projekteList.find(r => r.record_id === extractRecordId(record.fields.projekt));
  const kundeTarget = kundenList.find(r => r.record_id === extractRecordId(record.fields.kunde));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('rechnungen', 'rechnungsnummer')} value={record.fields.rechnungsnummer} format="text" />
        <RecordField label={fieldLabel('rechnungen', 'rechnungsdatum')} value={record.fields.rechnungsdatum} format="date" />
        <RecordField label={fieldLabel('rechnungen', 'faelligkeitsdatum')} value={record.fields.faelligkeitsdatum} format="date" />
        <RecordField label={fieldLabel('rechnungen', 'betrag')} value={record.fields.betrag} format="text" />
        <RecordField label={fieldLabel('rechnungen', 'waehrung')} value={record.fields.waehrung} format="text" />
        <RecordField label={fieldLabel('rechnungen', 'status')} value={record.fields.status} format="pill" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={2}>
        <RecordRelation
          label={fieldLabel('rechnungen', 'projekt')}
          name={projektTarget ? (displayNameOf('projekte', projektTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[projektTarget?.fields.waehrung].filter(Boolean).join(' · ') || undefined}
          onClick={projektTarget && onOpenProjekte ? () => onOpenProjekte!(projektTarget!) : undefined}
        />
        <RecordRelation
          label={fieldLabel('rechnungen', 'kunde')}
          name={kundeTarget ? (displayNameOf('kunden', kundeTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[kundeTarget?.fields.email].filter(Boolean).join(' · ') || undefined}
          onClick={kundeTarget && onOpenKunden ? () => onOpenKunden!(kundeTarget!) : undefined}
        />
      </RecordSection>

      <SatelliteSection
        title={appLabel('zahlungseingaenge')}
        items={zahlungseingaengeList.filter(r => extractRecordId(r.fields.rechnung) === record.record_id)}
        map={r => ({ name: displayNameOf('zahlungseingaenge', r.fields as Record<string, unknown>) || appLabel('zahlungseingaenge'), meta: displayPart(r.fields.zahlungsdatum) })}
        onOpen={onOpenZahlungseingaenge}
        onAdd={onAddZahlungseingaenge}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.RECHNUNGEN} recordId={record.record_id} readOnly={!perms.canWrite('rechnungen')} />
    </>
  );
}
