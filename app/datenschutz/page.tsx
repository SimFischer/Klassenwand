export default function Page() {
  return (
    <main className="legal">
      <p className="eyebrow">WENIG DATEN. VIEL AUSTAUSCH.</p>
      <h1>Datenschutzerklärung</h1>
      <p>
        Platzhalter – vor dem öffentlichen Betrieb durch den Betreiber auf die
        konkrete Rechtsgrundlage, den Hosting-Anbieter und dessen Verarbeitung
        ergänzen.
      </p>
      <h2>Was wird gespeichert?</h2>
      <p>
        Wir speichern Fragen und Titel, Spalten, Begriffe, Beiträge, freiwillige
        Kürzel und Antworten sowie Erstellungs- und Ablaufzeiten. Eine zufällige
        anonyme Gerätekennung dient der Begrenzung von Eingaben und der
        Zuordnung eigener Beiträge. Bitte keine vollen Namen oder
        personenbezogenen Inhalte eingeben.
      </p>
      <h2>Lokaler Browserspeicher</h2>
      <p>
        In localStorage liegen die zufällige Gerätekennung und die Liste eigener
        Aktivitäten mit geheimem Lehrkraft-Link. Es gibt keine Anmeldung,
        Tracking-Cookies oder Analytics. Schriftarten und Bibliotheken werden
        selbst ausgeliefert. Fremde Inhalte und externe CDNs werden nicht
        eingebunden. Der lokale Speicher kann über die Browser-Einstellungen
        gelöscht werden; dadurch gehen die Lehrkraft-Links und die Zuordnung
        eigener Beiträge verloren.
      </p>
      <p>
        „Gruppen einteilen“ und „Glücksrad“ arbeiten ausschließlich im Browser.
        Namenslisten, Gruppenregeln und Stärke-Einschätzungen liegen nur im
        localStorage dieses Geräts und werden nicht an den Server übertragen.
      </p>
      <h2>Speicherdauer und Löschung</h2>
      <p>
        Aktivitäten sind genau sieben Tage erreichbar. Anschließend liefern sie
        sofort 404. Ein regelmäßiger Aufräumjob löscht die abgelaufenen
        Datensätze vollständig; die Lehrkraft kann früher löschen. Kurzfristige
        Zähler zur Erstellung von Aktivitäten werden ebenfalls aufgeräumt. Lokal
        gespeicherte Aktivitätslinks werden nach sieben Tagen nicht mehr
        angezeigt.
      </p>
      <h2>Hosting und Betroffenenrechte</h2>
      <p>
        Die Anwendung speichert keine IP-Adressen. Der Betreiber muss
        Zugriffsprotokolle beim Hosting und beim Reverse-Proxy entsprechend
        deaktivieren oder anonymisieren und die Aufbewahrung von Backups
        festlegen. [Hosting-Anbieter, EU-Standort, Rechtsgrundlage,
        Datenschutzkontakt, Aufsichtsbehörde und Informationen zu Auskunft,
        Berichtigung und Löschung ergänzen.]
      </p>
    </main>
  );
}
